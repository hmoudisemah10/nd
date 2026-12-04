export type GameType =
  | "casse-briques"
  | "tranche-tout"
  | "lance-pierre"
  | "demolition"
  | "viseur"
  | "crie-pour-casser"
  | "laser-miroirs"
  | "pic-a-glace"
  | "fusee"
  | "battle-royale"
  | "invasion-cookies"
  | "golf-gravitationnel"
  | "defense-antivirus"
  | "frappe-clavier"
  | "gestes-magiques"
  | "casse-briques-boss";

export type InnovationType = "positive" | "negative";

export interface InnovationQuestion {
  texte: string;
  choix: string[];
  reponse: number;
}

export interface Innovation {
  id: string;
  nom: string;
  type: InnovationType;
  icone: string;
  image?: string;
  info: string;
  question: InnovationQuestion;
  a_verifier?: boolean;
}

export interface YearData {
  annee: number;
  jeu: GameType;
  theme: string;
  imaginaire?: boolean;
  a_verifier?: boolean;
  innovations: Innovation[];
}

export interface InnovationsDataset {
  annees: YearData[];
}

export interface ActiveBonus {
  id: string;
  label: string;
  kind: "bonus" | "malus";
  expiresAt: number | null;
}

export interface LevelOutcome {
  status: "success" | "failure" | "victory";
  fromYear: number;
  toYear: number;
  reason?: "lives" | "question";
  scoreDelta: number;
}
