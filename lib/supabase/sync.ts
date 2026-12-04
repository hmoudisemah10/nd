"use client";

import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";

export interface LeaderboardEntry {
  pseudo: string;
  meilleur_score: number;
  annee_max: number;
  victoire: boolean;
}

export interface EnsurePlayerResult {
  userId: string | null;
  online: boolean;
}

export async function ensureAnonymousPlayer(pseudo?: string): Promise<EnsurePlayerResult> {
  if (!isSupabaseConfigured()) {
    return { userId: null, online: false };
  }
  const supabase = createSupabaseBrowserClient();
  if (!supabase) {
    return { userId: null, online: false };
  }

  try {
    const { data: userData, error: userError } = await supabase.auth.getUser();
    let user = userData.user;

    if (userError || !user) {
      const { data: anonData, error: anonError } = await supabase.auth.signInAnonymously();
      if (anonError || !anonData.user) {
        console.warn("[Supabase] Connexion anonyme indisponible :", anonError?.message);
        return { userId: null, online: false };
      }
      user = anonData.user;
    }

    const cleanPseudo = (pseudo ?? "").trim().slice(0, 20);
    const validPseudo = cleanPseudo.length >= 2 ? cleanPseudo : `Joueur-${user.id.slice(0, 4)}`;

    const { error: upsertError } = await supabase
      .from("joueurs")
      .upsert({ id: user.id, pseudo: validPseudo }, { onConflict: "id" });

    if (upsertError) {
      console.warn("[Supabase] Erreur sauvegarde joueur :", upsertError.message);
      return { userId: user.id, online: false };
    }

    return { userId: user.id, online: true };
  } catch (err) {
    console.warn("[Supabase] Mode hors ligne activé :", err);
    return { userId: null, online: false };
  }
}

export async function syncProgressionToSupabase(payload: {
  pseudo?: string;
  anneeActuelle: number;
  anneeMax: number;
  innovationsDebloquees: string[];
  score: number;
}): Promise<boolean> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return false;

  try {
    const { userId, online } = await ensureAnonymousPlayer(payload.pseudo);
    if (!online || !userId) return false;

    const { error } = await supabase.from("progression").upsert(
      {
        joueur_id: userId,
        annee_actuelle: payload.anneeActuelle,
        annee_max: payload.anneeMax,
        innovations_debloquees: payload.innovationsDebloquees,
        score: payload.score,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "joueur_id" }
    );

    if (error) {
      console.warn("[Supabase] Erreur sync progression :", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("[Supabase] Sync progression ignorée (hors ligne) :", err);
    return false;
  }
}

export async function recordAnswerToSupabase(
  innovationId: string,
  correct: boolean,
  pseudo?: string
): Promise<boolean> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return false;

  try {
    const { userId, online } = await ensureAnonymousPlayer(pseudo);
    if (!online || !userId) return false;

    const { error } = await supabase.from("reponses").insert({
      joueur_id: userId,
      innovation_id: innovationId,
      correcte: correct,
    });

    if (error) {
      console.warn("[Supabase] Erreur enregistrement réponse :", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("[Supabase] Enregistrement réponse ignoré (hors ligne) :", err);
    return false;
  }
}

export async function recordGamePartyToSupabase(payload: {
  pseudo?: string;
  anneeAtteinte: number;
  score: number;
  victoire: boolean;
  dureeSecondes: number | null;
}): Promise<boolean> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return false;

  try {
    const { userId, online } = await ensureAnonymousPlayer(payload.pseudo);
    if (!online || !userId) return false;

    const cleanPseudo = (payload.pseudo ?? "").trim().slice(0, 20);
    const validPseudo = cleanPseudo.length >= 2 ? cleanPseudo : `Joueur-${userId.slice(0, 4)}`;

    const { error } = await supabase.from("parties").insert({
      joueur_id: userId,
      pseudo: validPseudo,
      annee_atteinte: payload.anneeAtteinte,
      score: payload.score,
      victoire: payload.victoire,
      duree_secondes: payload.dureeSecondes,
    });

    if (error) {
      console.warn("[Supabase] Erreur enregistrement partie :", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("[Supabase] Enregistrement partie ignoré (hors ligne) :", err);
    return false;
  }
}

export async function fetchLeaderboard(): Promise<{
  online: boolean;
  rows: LeaderboardEntry[];
  error?: string;
}> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) {
    return {
      online: false,
      rows: [],
      error: "Supabase n'est pas configuré dans cet environnement.",
    };
  }

  try {
    const { data, error } = await supabase
      .from("classement")
      .select("pseudo, meilleur_score, annee_max, victoire")
      .limit(20);

    if (error) {
      return { online: false, rows: [], error: error.message };
    }

    return {
      online: true,
      rows: (data ?? []) as LeaderboardEntry[],
    };
  } catch (err) {
    return {
      online: false,
      rows: [],
      error: err instanceof Error ? err.message : "Erreur réseau Supabase",
    };
  }
}
