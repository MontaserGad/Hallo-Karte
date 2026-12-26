export type PageRoute = "landing" | "dashboard" | "flashcards" | "quiz" | "collections" | "upload";

export type CefrLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export type GermanArticle = "der" | "die" | "das" | "";

export interface Flashcard {
  id: string;
  german: string;
  article: GermanArticle;
  arabic: string;
  pronunciation: string;
  exampleDe: string;
  exampleAr: string;
  category: string;
  learned: boolean;
  reviewCount: number;
  favorite?: boolean;
  grammarNote?: string;
  level?: CefrLevel;
}

export interface Collection {
  id: string;
  title: string;
  description: string;
  level: CefrLevel;
  accent: "sky" | "teal" | "yellow" | "coral";
  source: "starter" | "pdf" | "custom";
  createdAt: string;
  cards: Flashcard[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  level: CefrLevel;
  avatarColor: "sky" | "teal" | "coral" | "yellow";
  dailyGoal: number;
  streakDays: number;
  joinedAt: string;
}

export interface ProgressState {
  totalScore: number;
  todayLearned: number;
  lastStudyDate: string;
  quizzesCompleted: number;
  bestQuizAccuracy: number;
}
