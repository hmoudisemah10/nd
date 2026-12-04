import { createClient } from "@supabase/supabase-js";
import rawInnovations from "@/data/innovations.json";
import { validateInnovationsDataset } from "@/lib/validation";
import type { GameType, Innovation, InnovationsDataset, YearData } from "@/types/innovation";

const validatedDataset: InnovationsDataset = validateInnovationsDataset(rawInnovations);

export function getDataset(): InnovationsDataset {
  return validatedDataset;
}

export function getAllYears(): YearData[] {
  return validatedDataset.annees;
}

export function getYearData(annee: number, dataset: InnovationsDataset = validatedDataset): YearData {
  const found = dataset.annees.find((y) => y.annee === annee);
  return found ?? dataset.annees[0];
}

export function getAllInnovations(): Array<Innovation & { annee: number }> {
  return validatedDataset.annees.flatMap((year) =>
    year.innovations.map((innovation) => ({
      ...innovation,
      annee: year.annee,
    }))
  );
}

export function getInnovationById(id: string): (Innovation & { annee: number }) | undefined {
  for (const year of validatedDataset.annees) {
    const match = year.innovations.find((inn) => inn.id === id);
    if (match) {
      return { ...match, annee: year.annee };
    }
  }
  return undefined;
}

export async function loadDatasetFromSupabaseWithFallback(): Promise<{
  dataset: InnovationsDataset;
  source: "supabase" | "local";
}> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return { dataset: validatedDataset, source: "local" };
  }

  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false },
    });

    const [{ data: anneesRows, error: anneesErr }, { data: innRows, error: innErr }] =
      await Promise.all([
        supabase.from("annees").select("annee, jeu, theme, imaginaire, a_verifier").order("annee"),
        supabase
          .from("innovations")
          .select("id, annee, nom, type, icone, image, info, question_texte, question_choix, question_reponse"),
      ]);

    if (anneesErr || innErr || !anneesRows?.length || !innRows?.length) {
      return { dataset: validatedDataset, source: "local" };
    }

    const byYear = new Map<number, Innovation[]>();
    for (const row of innRows) {
      const list = byYear.get(row.annee) ?? [];
      list.push({
        id: row.id,
        nom: row.nom,
        type: row.type,
        icone: row.icone ?? "💡",
        ...(row.image ? { image: row.image } : {}),
        info: row.info,
        question: {
          texte: row.question_texte,
          choix: Array.isArray(row.question_choix) ? (row.question_choix as string[]) : [],
          reponse: row.question_reponse,
        },
      });
      byYear.set(row.annee, list);
    }

    const reconstructed: InnovationsDataset = validateInnovationsDataset({
      annees: anneesRows.map((y) => ({
        annee: y.annee,
        jeu: y.jeu as GameType,
        theme: y.theme,
        ...(y.imaginaire ? { imaginaire: true } : {}),
        ...(y.a_verifier ? { a_verifier: true } : {}),
        innovations: byYear.get(y.annee) ?? [],
      })),
    });

    return { dataset: reconstructed, source: "supabase" };
  } catch (err) {
    console.warn("[Supabase] Fallback vers innovations.json local :", err);
    return { dataset: validatedDataset, source: "local" };
  }
}
