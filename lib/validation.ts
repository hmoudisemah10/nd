import { z } from "zod";
import type { InnovationsDataset } from "@/types/innovation";

export const GameTypeSchema = z.enum([
  "casse-briques",
  "tranche-tout",
  "lance-pierre",
  "demolition",
  "viseur",
  "crie-pour-casser",
  "laser-miroirs",
  "pic-a-glace",
  "fusee",
  "battle-royale",
  "invasion-cookies",
  "golf-gravitationnel",
  "defense-antivirus",
  "frappe-clavier",
  "gestes-magiques",
  "casse-briques-boss",
]);

export const InnovationQuestionSchema = z
  .object({
    texte: z.string().min(1),
    choix: z.array(z.string().min(1)).min(2),
    reponse: z.number().int().nonnegative(),
  })
  .refine((q) => q.reponse < q.choix.length, {
    message: "L'index de bonne réponse dépasse le nombre de choix.",
  });

export const InnovationSchema = z.object({
  id: z.string().min(1),
  nom: z.string().min(1),
  type: z.enum(["positive", "negative"]),
  icone: z.string().min(1),
  image: z.string().min(1).optional(),
  info: z.string().min(1),
  question: InnovationQuestionSchema,
  a_verifier: z.boolean().optional(),
});

export const YearDataSchema = z.object({
  annee: z.number().int().min(2006).max(2027),
  jeu: GameTypeSchema,
  theme: z.string().min(1),
  imaginaire: z.boolean().optional(),
  a_verifier: z.boolean().optional(),
  innovations: z.array(InnovationSchema).min(1),
});

export const InnovationsDatasetSchema = z.object({
  annees: z.array(YearDataSchema).length(22),
});

export function validateInnovationsDataset(raw: unknown): InnovationsDataset {
  return InnovationsDatasetSchema.parse(raw);
}
