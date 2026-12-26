import type { CefrLevel, Collection, Flashcard, GermanArticle } from "@/src/types";
import { INITIAL_COLLECTIONS } from "@/src/data/seedData";
import { getSupabaseClient } from "./supabaseClient";
import { formatGermanTerm } from "./speech";

function collectionsKey(userId: string | null): string {
  return `hallo_karte_collections_v2:${userId || "guest"}`;
}

function cardMetaKey(userId: string | null): string {
  return `hallo_karte_card_meta_v2:${userId || "guest"}`;
}

function ownedIdsKey(userId: string | null): string {
  return `hallo_karte_owned_col_ids_v1:${userId || "guest"}`;
}

interface DbCollectionRow {
  id: string;
  name: string;
  level: string | null;
  color: string | null;
  description: string | null;
  created_at: string | null;
  user_id?: string | null;
}

interface DbFlashcardRow {
  id: string;
  collection_id: string;
  front: string;
  back: string;
  example: string | null;
  grammar_note: string | null;
  is_mastered: boolean | null;
  created_at: string | null;
}

interface LocalCardMeta {
  favorite?: boolean;
  pronunciation?: string;
  category?: string;
  reviewCount?: number;
  level?: CefrLevel;
}

const VALID_LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
const VALID_ACCENTS: Array<Collection["accent"]> = ["sky", "teal", "yellow", "coral"];

// Tracks at runtime whether the connected Supabase `collections` table has a `user_id` column
let supabaseSupportsUserId: boolean | null = null;

function isMissingUserIdColumnError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  if (err.code === "42703" || err.code === "PGRST204") return true;
  const msg = (err.message || "").toLowerCase();
  return msg.includes("user_id") && (msg.includes("does not exist") || msg.includes("schema cache") || msg.includes("column"));
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function normalizeLevel(value: string | null | undefined): CefrLevel {
  const upper = String(value ?? "").toUpperCase() as CefrLevel;
  return VALID_LEVELS.includes(upper) ? upper : "A1";
}

function normalizeAccent(value: string | null | undefined): Collection["accent"] {
  const lower = String(value ?? "").toLowerCase() as Collection["accent"];
  return VALID_ACCENTS.includes(lower) ? lower : "teal";
}

function splitGermanFront(front: string): { article: GermanArticle; german: string } {
  const trimmed = front.trim();
  const match = trimmed.match(/^(der|die|das)\s+(.+)$/i);
  if (match) {
    return {
      article: match[1].toLowerCase() as GermanArticle,
      german: match[2].trim(),
    };
  }
  return { article: "", german: trimmed };
}

function serializeExample(exampleDe: string, exampleAr: string): string {
  const de = exampleDe.trim();
  const ar = exampleAr.trim();
  if (de && ar && ar !== de) {
    return `${de}\n${ar}`;
  }
  return de || ar;
}

function parseExample(raw: string | null | undefined): { exampleDe: string; exampleAr: string } {
  const cleaned = String(raw ?? "").trim();
  if (!cleaned) {
    return { exampleDe: "", exampleAr: "" };
  }
  const parts = cleaned.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return { exampleDe: parts[0], exampleAr: parts.slice(1).join(" ") };
  }
  return { exampleDe: parts[0], exampleAr: "" };
}

function readLocalCardMeta(userId: string | null): Record<string, LocalCardMeta> {
  try {
    const raw = localStorage.getItem(cardMetaKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, LocalCardMeta>) : {};
  } catch {
    return {};
  }
}

function writeLocalCardMeta(userId: string | null, meta: Record<string, LocalCardMeta>): void {
  try {
    localStorage.setItem(cardMetaKey(userId), JSON.stringify(meta));
  } catch {
    // Ignore quota errors
  }
}

function readOwnedCollectionIds(userId: string | null): string[] {
  try {
    const raw = localStorage.getItem(ownedIdsKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function addOwnedCollectionId(userId: string | null, collectionId: string): void {
  const existing = readOwnedCollectionIds(userId);
  if (!existing.includes(collectionId)) {
    try {
      localStorage.setItem(ownedIdsKey(userId), JSON.stringify([...existing, collectionId]));
    } catch {
      // Ignore quota errors
    }
  }
}

function removeOwnedCollectionId(userId: string | null, collectionId: string): void {
  const next = readOwnedCollectionIds(userId).filter((id) => id !== collectionId);
  try {
    localStorage.setItem(ownedIdsKey(userId), JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
}

export function saveCardMeta(userId: string | null, cardId: string, patch: Partial<LocalCardMeta>): void {
  const all = readLocalCardMeta(userId);
  all[cardId] = { ...(all[cardId] ?? {}), ...patch };
  writeLocalCardMeta(userId, all);
}

function removeCardMeta(userId: string | null, cardIds: string[]): void {
  const all = readLocalCardMeta(userId);
  let changed = false;
  for (const id of cardIds) {
    if (id in all) {
      delete all[id];
      changed = true;
    }
  }
  if (changed) {
    writeLocalCardMeta(userId, all);
  }
}

/**
 * Loads collections strictly scoped to `userId`.
 * - Signed-in users start cleanly with `[]` (no other user's decks, no pre-filled demo progress).
 * - Signed-out guests also start cleanly with `[]` so logging out never reveals pre-filled or old saved decks.
 */
export function loadLocalCollections(userId: string | null): Collection[] {
  try {
    const raw = localStorage.getItem(collectionsKey(userId));
    if (raw === null) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    if (!userId) {
      // Strip legacy auto-seeded starter collections that previous versions persisted under guest
      return (parsed as Collection[]).filter((c) => c.source !== "starter");
    }
    return parsed as Collection[];
  } catch {
    return [];
  }
}

export function clearGuestLocalData(): void {
  try {
    localStorage.removeItem(collectionsKey(null));
    localStorage.removeItem(cardMetaKey(null));
    localStorage.removeItem(ownedIdsKey(null));
  } catch {
    // Ignore storage errors
  }
}

export function persistLocalCollections(userId: string | null, collections: Collection[]): void {
  try {
    localStorage.setItem(collectionsKey(userId), JSON.stringify(collections));
  } catch {
    // Ignore quota errors
  }
}

export function cloneStarterCollectionsForUser(): Collection[] {
  const today = new Date().toISOString().slice(0, 10);
  return INITIAL_COLLECTIONS.map((col) => ({
    ...col,
    id: generateId(),
    source: "custom" as const,
    createdAt: today,
    cards: col.cards.map((card) => ({
      ...card,
      id: generateId(),
      learned: false,
      reviewCount: 0,
      favorite: false,
    })),
  }));
}

function mapDbToCollections(
  userId: string | null,
  colRows: DbCollectionRow[],
  cardRows: DbFlashcardRow[]
): Collection[] {
  const metaMap = readLocalCardMeta(userId);
  const cardsByCol = new Map<string, Flashcard[]>();

  for (const row of cardRows) {
    const { article, german } = splitGermanFront(row.front || "");
    const { exampleDe, exampleAr } = parseExample(row.example);
    const meta = metaMap[row.id];

    const card: Flashcard = {
      id: row.id,
      german,
      article,
      arabic: row.back || "",
      pronunciation: meta?.pronunciation || "—",
      exampleDe,
      exampleAr,
      category: meta?.category || "مفردات",
      grammarNote: row.grammar_note || "",
      learned: Boolean(row.is_mastered),
      reviewCount: meta?.reviewCount ?? 0,
      favorite: meta?.favorite ?? false,
      level: meta?.level,
    };

    const list = cardsByCol.get(row.collection_id) ?? [];
    list.push(card);
    cardsByCol.set(row.collection_id, list);
  }

  return colRows.map((row) => {
    const level = normalizeLevel(row.level);
    const cards = (cardsByCol.get(row.id) ?? []).map((card) => ({
      ...card,
      level: card.level ?? level,
    }));

    return {
      id: row.id,
      title: row.name,
      description: row.description || "",
      level,
      accent: normalizeAccent(row.color),
      source: "custom",
      createdAt: (row.created_at || new Date().toISOString()).slice(0, 10),
      cards,
    };
  });
}

function toDbFlashcardRow(collectionId: string, card: Flashcard): DbFlashcardRow {
  return {
    id: card.id,
    collection_id: collectionId,
    front: formatGermanTerm(card.article, card.german),
    back: card.arabic,
    example: serializeExample(card.exampleDe, card.exampleAr),
    grammar_note: card.grammarNote || "",
    is_mastered: Boolean(card.learned),
    created_at: new Date().toISOString(),
  };
}

export const collectionsRepository = {
  createId: generateId,

  async fetchAll(userId: string | null): Promise<{ collections: Collection[]; source: "supabase" | "local" }> {
    // Guests always stay in their isolated local preview sandbox
    if (!userId) {
      return { collections: loadLocalCollections(null), source: "local" };
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      return { collections: loadLocalCollections(userId), source: "local" };
    }

    try {
      // Primary path: filter strictly by user_id in Supabase
      if (supabaseSupportsUserId !== false) {
        const colRes = await supabase
          .from("collections")
          .select("id, name, level, color, description, created_at, user_id")
          .eq("user_id", userId)
          .order("created_at", { ascending: false });

        if (!colRes.error) {
          supabaseSupportsUserId = true;
          const colRows = (colRes.data ?? []) as DbCollectionRow[];
          if (colRows.length === 0) {
            persistLocalCollections(userId, []);
            return { collections: [], source: "supabase" };
          }
          const colIds = colRows.map((c) => c.id);
          const cardRes = await supabase
            .from("flashcards")
            .select("id, collection_id, front, back, example, grammar_note, is_mastered, created_at")
            .in("collection_id", colIds)
            .order("created_at", { ascending: false });

          if (cardRes.error) {
            console.warn("Supabase cards read failed, using localStorage:", cardRes.error.message);
            return { collections: loadLocalCollections(userId), source: "local" };
          }

          const mapped = mapDbToCollections(userId, colRows, (cardRes.data ?? []) as DbFlashcardRow[]);
          persistLocalCollections(userId, mapped);
          return { collections: mapped, source: "supabase" };
        }

        if (isMissingUserIdColumnError(colRes.error)) {
          supabaseSupportsUserId = false;
        } else {
          console.warn("Supabase read failed, falling back to localStorage:", colRes.error.message);
          return { collections: loadLocalCollections(userId), source: "local" };
        }
      }

      // Safe fallback if `collections.user_id` column hasn't been added yet:
      // NEVER load other users' collections! Only sync collection IDs owned by THIS user.
      const ownedIds = readOwnedCollectionIds(userId);
      if (ownedIds.length === 0) {
        return { collections: loadLocalCollections(userId), source: "local" };
      }

      const [colRes, cardRes] = await Promise.all([
        supabase
          .from("collections")
          .select("id, name, level, color, description, created_at")
          .in("id", ownedIds)
          .order("created_at", { ascending: false }),
        supabase
          .from("flashcards")
          .select("id, collection_id, front, back, example, grammar_note, is_mastered, created_at")
          .in("collection_id", ownedIds)
          .order("created_at", { ascending: false }),
      ]);

      if (colRes.error || cardRes.error) {
        return { collections: loadLocalCollections(userId), source: "local" };
      }

      const colRows = (colRes.data ?? []) as DbCollectionRow[];
      if (colRows.length === 0) {
        return { collections: loadLocalCollections(userId), source: "local" };
      }

      const mapped = mapDbToCollections(userId, colRows, (cardRes.data ?? []) as DbFlashcardRow[]);
      persistLocalCollections(userId, mapped);
      return { collections: mapped, source: "supabase" };
    } catch (err) {
      console.warn("Supabase unreachable, falling back to localStorage:", err);
      return { collections: loadLocalCollections(userId), source: "local" };
    }
  },

  async createCollectionWithCards(userId: string | null, collection: Collection): Promise<void> {
    if (!userId) return;
    addOwnedCollectionId(userId, collection.id);

    for (const card of collection.cards) {
      saveCardMeta(userId, card.id, {
        favorite: card.favorite,
        pronunciation: card.pronunciation,
        category: card.category,
        reviewCount: card.reviewCount,
        level: card.level,
      });
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;

    try {
      const baseRow = {
        id: collection.id,
        name: collection.title,
        level: collection.level,
        color: collection.accent,
        description: collection.description,
        created_at: new Date().toISOString(),
      };

      let insertRes =
        supabaseSupportsUserId !== false
          ? await supabase.from("collections").insert({ ...baseRow, user_id: userId })
          : await supabase.from("collections").insert(baseRow);

      if (insertRes.error && isMissingUserIdColumnError(insertRes.error)) {
        supabaseSupportsUserId = false;
        insertRes = await supabase.from("collections").insert(baseRow);
      } else if (!insertRes.error && supabaseSupportsUserId !== false) {
        supabaseSupportsUserId = true;
      }

      if (insertRes.error) {
        console.warn("Supabase createCollection failed (kept locally):", insertRes.error.message);
        return;
      }

      if (collection.cards.length > 0) {
        const rows = collection.cards.map((card) => toDbFlashcardRow(collection.id, card));
        const { error: cardsError } = await supabase.from("flashcards").insert(rows);
        if (cardsError) {
          console.warn("Supabase insert flashcards failed (kept locally):", cardsError.message);
        }
      }
    } catch (err) {
      console.warn("Supabase createCollectionWithCards error:", err);
    }
  },

  async updateCollection(
    userId: string | null,
    collectionId: string,
    patch: Pick<Collection, "title" | "description" | "level" | "accent">
  ): Promise<void> {
    if (!userId) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    try {
      let query = supabase
        .from("collections")
        .update({
          name: patch.title,
          description: patch.description,
          level: patch.level,
          color: patch.accent,
        })
        .eq("id", collectionId);
      if (supabaseSupportsUserId === true) {
        query = query.eq("user_id", userId);
      }
      const { error } = await query;
      if (error) {
        console.warn("Supabase updateCollection failed:", error.message);
      }
    } catch (err) {
      console.warn("Supabase updateCollection error:", err);
    }
  },

  async deleteCollection(userId: string | null, collectionId: string, cardIds: string[]): Promise<void> {
    removeCardMeta(userId, cardIds);
    removeOwnedCollectionId(userId, collectionId);
    if (!userId) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    try {
      await supabase.from("flashcards").delete().eq("collection_id", collectionId);
      let query = supabase.from("collections").delete().eq("id", collectionId);
      if (supabaseSupportsUserId === true) {
        query = query.eq("user_id", userId);
      }
      const { error } = await query;
      if (error) {
        console.warn("Supabase deleteCollection failed:", error.message);
      }
    } catch (err) {
      console.warn("Supabase deleteCollection error:", err);
    }
  },

  async createCard(userId: string | null, collectionId: string, card: Flashcard): Promise<void> {
    saveCardMeta(userId, card.id, {
      favorite: card.favorite,
      pronunciation: card.pronunciation,
      category: card.category,
      reviewCount: card.reviewCount,
      level: card.level,
    });
    if (!userId) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    try {
      const { error } = await supabase
        .from("flashcards")
        .insert(toDbFlashcardRow(collectionId, card));
      if (error) {
        console.warn("Supabase createCard failed:", error.message);
      }
    } catch (err) {
      console.warn("Supabase createCard error:", err);
    }
  },

  async updateCard(
    userId: string | null,
    cardId: string,
    nextCard: Flashcard,
    patch: Partial<Flashcard>
  ): Promise<void> {
    saveCardMeta(userId, cardId, {
      favorite: nextCard.favorite,
      pronunciation: nextCard.pronunciation,
      category: nextCard.category,
      reviewCount: nextCard.reviewCount,
      level: nextCard.level,
    });
    if (!userId) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    try {
      const dbPatch: Record<string, unknown> = {};
      if ("german" in patch || "article" in patch) {
        dbPatch.front = formatGermanTerm(nextCard.article, nextCard.german);
      }
      if ("arabic" in patch) {
        dbPatch.back = nextCard.arabic;
      }
      if ("exampleDe" in patch || "exampleAr" in patch) {
        dbPatch.example = serializeExample(nextCard.exampleDe, nextCard.exampleAr);
      }
      if ("grammarNote" in patch) {
        dbPatch.grammar_note = nextCard.grammarNote || "";
      }
      if ("learned" in patch) {
        dbPatch.is_mastered = Boolean(nextCard.learned);
      }

      if (Object.keys(dbPatch).length === 0) return;

      const { error } = await supabase.from("flashcards").update(dbPatch).eq("id", cardId);
      if (error) {
        console.warn("Supabase updateCard failed:", error.message);
      }
    } catch (err) {
      console.warn("Supabase updateCard error:", err);
    }
  },

  async deleteCard(userId: string | null, cardId: string): Promise<void> {
    removeCardMeta(userId, [cardId]);
    if (!userId) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    try {
      const { error } = await supabase.from("flashcards").delete().eq("id", cardId);
      if (error) {
        console.warn("Supabase deleteCard failed:", error.message);
      }
    } catch (err) {
      console.warn("Supabase deleteCard error:", err);
    }
  },
};
