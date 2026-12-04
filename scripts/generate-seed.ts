import fs from "node:fs";
import path from "node:path";
import { validateInnovationsDataset } from "../lib/validation";

function sqlString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function sqlNullableString(value: string | undefined): string {
  return value === undefined ? "null" : sqlString(value);
}

function main(): void {
  const jsonPath = path.join(process.cwd(), "data", "innovations.json");
  const raw = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
  const dataset = validateInnovationsDataset(raw);

  const lines: string[] = [
    "-- Fichier généré automatiquement par scripts/generate-seed.ts",
    "-- Ne pas éditer à la main.",
    "",
  ];

  for (const year of dataset.annees) {
    lines.push(
      `insert into public.annees (annee, jeu, theme, imaginaire, a_verifier)` +
        ` values (${year.annee}, ${sqlString(year.jeu)}, ${sqlString(year.theme)}, ${Boolean(year.imaginaire)}, ${Boolean(year.a_verifier)})` +
        ` on conflict (annee) do update set` +
        ` jeu = excluded.jeu,` +
        ` theme = excluded.theme,` +
        ` imaginaire = excluded.imaginaire,` +
        ` a_verifier = excluded.a_verifier;`
    );

    for (const inn of year.innovations) {
      const choixJson = JSON.stringify(inn.question.choix);
      lines.push(
        `insert into public.innovations (id, annee, nom, type, icone, image, info, question_texte, question_choix, question_reponse)` +
          ` values (${sqlString(inn.id)}, ${year.annee}, ${sqlString(inn.nom)}, ${sqlString(inn.type)}, ${sqlNullableString(inn.icone)}, ${sqlNullableString(inn.image)}, ${sqlString(inn.info)}, ${sqlString(inn.question.texte)}, ${sqlString(choixJson)}::jsonb, ${inn.question.reponse})` +
          ` on conflict (id) do update set` +
          ` annee = excluded.annee,` +
          ` nom = excluded.nom,` +
          ` type = excluded.type,` +
          ` icone = excluded.icone,` +
          ` image = excluded.image,` +
          ` info = excluded.info,` +
          ` question_texte = excluded.question_texte,` +
          ` question_choix = excluded.question_choix,` +
          ` question_reponse = excluded.question_reponse;`
      );
    }
    lines.push("");
  }

  const outPath = path.join(process.cwd(), "supabase", "seed.sql");
  fs.writeFileSync(outPath, lines.join("\n"), "utf-8");

  const totalInnovations = dataset.annees.reduce((acc, y) => acc + y.innovations.length, 0);
  console.log(
    `Generated supabase/seed.sql (${dataset.annees.length} années, ${totalInnovations} innovations)`
  );
}

main();
