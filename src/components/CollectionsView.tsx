import { useState, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  FileUp,
  Heart,
  Layers,
  Pencil,
  Plus,
  Search,
  Trash2,
  Volume2,
  X,
  BookOpen,
  BrainCircuit,
} from "lucide-react";
import type { CefrLevel, Collection, Flashcard, GermanArticle } from "@/src/types";
import { formatGermanTerm, speakGerman } from "@/src/lib/speech";

interface CollectionsViewProps {
  collections: Collection[];
  isLoggedIn?: boolean;
  onOpenAuth?: () => void;
  onStudyCollection: (collectionId: string) => void;
  onQuizCollection: (collectionId: string) => void;
  onOpenUpload: () => void;
  onImportStarterDecks?: () => void;
  onCreateCollection: (col: Omit<Collection, "id" | "createdAt" | "cards">) => void;
  onUpdateCollection: (
    collectionId: string,
    patch: Pick<Collection, "title" | "description" | "level" | "accent">
  ) => void;
  onDeleteCollection: (collectionId: string) => void;
  onAddCard: (
    collectionId: string,
    card: Omit<Flashcard, "id" | "learned" | "reviewCount">
  ) => void;
  onUpdateCard: (collectionId: string, cardId: string, patch: Partial<Flashcard>) => void;
  onDeleteCard: (collectionId: string, cardId: string) => void;
  onToggleFavorite: (collectionId: string, cardId: string) => void;
}

const LEVELS: Array<"all" | CefrLevel> = ["all", "A1", "A2", "B1", "B2", "C1", "C2"];
const CEFR_OPTIONS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

const ACCENT_TOP: Record<Collection["accent"], string> = {
  sky: "bg-[#38BDF8]",
  teal: "bg-[#14B8A6]",
  yellow: "bg-[#FACC15]",
  coral: "bg-[#FB7185]",
};

export function CollectionsView({
  collections,
  isLoggedIn = true,
  onOpenAuth,
  onStudyCollection,
  onQuizCollection,
  onOpenUpload,
  onImportStarterDecks,
  onCreateCollection,
  onUpdateCollection,
  onDeleteCollection,
  onAddCard,
  onUpdateCard,
  onDeleteCard,
  onToggleFavorite,
}: CollectionsViewProps) {
  const [query, setQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState<"all" | CefrLevel>("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Create / Edit Collection Modal
  const [collectionModalMode, setCollectionModalMode] = useState<"create" | "edit" | null>(null);
  const [editingCollectionId, setEditingCollectionId] = useState<string | null>(null);
  const [colTitle, setColTitle] = useState("");
  const [colDesc, setColDesc] = useState("");
  const [colLevel, setColLevel] = useState<CefrLevel>("A1");
  const [colAccent, setColAccent] = useState<Collection["accent"]>("teal");

  // Add / Edit Card Modal
  const [cardModalState, setCardModalState] = useState<{
    mode: "add" | "edit";
    collectionId: string;
    cardId?: string;
  } | null>(null);
  const [cardGerman, setCardGerman] = useState("");
  const [cardArticle, setCardArticle] = useState<GermanArticle>("");
  const [cardArabic, setCardArabic] = useState("");
  const [cardLevel, setCardLevel] = useState<CefrLevel>("A1");
  const [cardGrammarNote, setCardGrammarNote] = useState("");
  const [cardExampleDe, setCardExampleDe] = useState("");
  const [cardExampleAr, setCardExampleAr] = useState("");
  const [cardFavorite, setCardFavorite] = useState(false);

  const totalFavorites = useMemo(
    () =>
      collections.reduce(
        (sum, col) => sum + col.cards.filter((c) => Boolean(c.favorite)).length,
        0
      ),
    [collections]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return collections
      .map((col) => {
        const matchingCards = col.cards.filter((c) => {
          if (favoritesOnly && !c.favorite) return false;
          if (!q) return true;
          return (
            c.german.toLowerCase().includes(q) ||
            c.article.toLowerCase().includes(q) ||
            c.arabic.toLowerCase().includes(q)
          );
        });
        const colMatchesQuery =
          !q ||
          col.title.toLowerCase().includes(q) ||
          col.description.toLowerCase().includes(q);
        const matchesLevel = levelFilter === "all" || col.level === levelFilter;

        if (!matchesLevel) return null;
        if (favoritesOnly && matchingCards.length === 0) return null;
        if (q && !colMatchesQuery && matchingCards.length === 0) return null;

        return {
          ...col,
          visibleCards: favoritesOnly || (q && !colMatchesQuery) ? matchingCards : col.cards,
        };
      })
      .filter((item): item is Collection & { visibleCards: Flashcard[] } => item !== null);
  }, [collections, query, levelFilter, favoritesOnly]);

  const openCreateCollection = () => {
    setCollectionModalMode("create");
    setEditingCollectionId(null);
    setColTitle("");
    setColDesc("");
    setColLevel("A1");
    setColAccent("teal");
  };

  const openEditCollection = (col: Collection) => {
    setCollectionModalMode("edit");
    setEditingCollectionId(col.id);
    setColTitle(col.title);
    setColDesc(col.description);
    setColLevel(col.level);
    setColAccent(col.accent);
  };

  const handleCollectionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!colTitle.trim()) return;
    if (collectionModalMode === "edit" && editingCollectionId) {
      onUpdateCollection(editingCollectionId, {
        title: colTitle.trim(),
        description: colDesc.trim() || "مجموعة مخصصة من بطاقاتي الألمانية.",
        level: colLevel,
        accent: colAccent,
      });
    } else {
      onCreateCollection({
        title: colTitle.trim(),
        description: colDesc.trim() || "مجموعة مخصصة من بطاقاتي الألمانية.",
        level: colLevel,
        accent: colAccent,
        source: "custom",
      });
    }
    setCollectionModalMode(null);
  };

  const openAddCard = (collection: Collection) => {
    setCardModalState({ mode: "add", collectionId: collection.id });
    setCardGerman("");
    setCardArticle("");
    setCardArabic("");
    setCardLevel(collection.level);
    setCardGrammarNote("");
    setCardExampleDe("");
    setCardExampleAr("");
    setCardFavorite(false);
  };

  const openEditCard = (collection: Collection, card: Flashcard) => {
    setCardModalState({ mode: "edit", collectionId: collection.id, cardId: card.id });
    setCardGerman(card.german);
    setCardArticle(card.article);
    setCardArabic(card.arabic);
    setCardLevel(card.level || collection.level);
    setCardGrammarNote(card.grammarNote || "");
    setCardExampleDe(card.exampleDe);
    setCardExampleAr(card.exampleAr);
    setCardFavorite(Boolean(card.favorite));
  };

  const handleCardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardModalState || !cardGerman.trim() || !cardArabic.trim()) return;

    const payload = {
      german: cardGerman.trim(),
      article: cardArticle,
      arabic: cardArabic.trim(),
      pronunciation: "—",
      level: cardLevel,
      grammarNote: cardGrammarNote.trim(),
      exampleDe: cardExampleDe.trim() || formatGermanTerm(cardArticle, cardGerman),
      exampleAr: cardExampleAr.trim() || cardArabic.trim(),
      category: "مخصص",
      favorite: cardFavorite,
    };

    if (cardModalState.mode === "edit" && cardModalState.cardId) {
      onUpdateCard(cardModalState.collectionId, cardModalState.cardId, payload);
    } else {
      onAddCard(cardModalState.collectionId, payload);
    }
    setCardModalState(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">مجموعاتي</h1>
          <p className="text-sm text-[#64748B] mt-1 tabular-nums">
            {collections.length} مجموعات · {totalFavorites} بطاقة مفضلة · عدّل أو احذف أي بطاقة أو مجموعة بسهولة
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#14B8A6] text-white hover:bg-[#0F766E] text-sm font-bold cursor-pointer transition-colors"
          >
            <FileUp className="w-4 h-4" />
            <span>استيراد من PDF</span>
          </button>
          <button
            type="button"
            onClick={openCreateCollection}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#0F172A] text-white hover:bg-[#1E293B] text-sm font-bold cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>مجموعة جديدة</span>
          </button>
        </div>
      </div>

      {/* Search, Favorites Only Toggle & Level Filter */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#94A3B8] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث عن كلمة ألمانية أو عربية..."
              className="w-full h-11 pr-10 pl-4 rounded-2xl bg-white shadow-soft text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/30"
            />
          </div>

          {/* Favorites Only Toggle */}
          <button
            type="button"
            aria-pressed={favoritesOnly}
            onClick={() => setFavoritesOnly((prev) => !prev)}
            className={`inline-flex items-center justify-center gap-2 h-11 px-4 rounded-2xl text-sm font-bold cursor-pointer transition-all whitespace-nowrap ${
              favoritesOnly
                ? "bg-[#FB7185] text-white shadow-soft"
                : "bg-white text-[#475569] shadow-soft hover:bg-[#FEF2F2] hover:text-[#E11D48]"
            }`}
          >
            <Heart className={`w-4 h-4 ${favoritesOnly ? "fill-current" : ""}`} />
            <span>المفضلة فقط</span>
            <span className="font-de text-xs tabular-nums">({totalFavorites})</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer whitespace-nowrap transition-colors ${
                levelFilter === lvl
                  ? "bg-[#0F172A] text-white"
                  : "bg-white text-[#475569] hover:bg-[#F7EFE2]"
              }`}
            >
              {lvl === "all" ? "الكل" : lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Collections Grid */}
      {collections.length === 0 ? (
        <div className="rounded-3xl bg-white shadow-soft p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#14B8A6]/15 text-[#0F766E] mx-auto flex items-center justify-center">
            <Layers className="w-8 h-8" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <p className="text-lg font-extrabold text-[#0F172A]">
              {isLoggedIn ? "لا توجد لديك مجموعات بعد" : "سجّل دخولك لعرض مجموعاتك"}
            </p>
            <p className="text-sm text-[#64748B] leading-relaxed">
              {isLoggedIn
                ? "تُحفظ هنا فقط المجموعات التي ترفعها أو تنشئها بحسابك الشخصي. ابدأ برفع ملف PDF أو إنشاء مجموعة جديدة."
                : "المجموعات المحفوظة خاصة بكل حساب ولا تظهر بعد تسجيل الخروج. سجّل الدخول بحسابك أو أنشئ حساباً جديداً للبدء."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            {!isLoggedIn && onOpenAuth && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#0F172A] text-white hover:bg-[#1E293B] text-sm font-bold cursor-pointer transition-colors"
              >
                <span>تسجيل الدخول</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenUpload}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#14B8A6] text-white hover:bg-[#0F766E] text-sm font-bold cursor-pointer transition-colors"
            >
              <FileUp className="w-4 h-4" />
              <span>استيراد من PDF</span>
            </button>
            {isLoggedIn && (
              <button
                type="button"
                onClick={openCreateCollection}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#0F172A] text-white hover:bg-[#1E293B] text-sm font-bold cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>مجموعة جديدة</span>
              </button>
            )}
            {isLoggedIn && onImportStarterDecks && (
              <button
                type="button"
                onClick={onImportStarterDecks}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#FFF9F0] text-[#0F172A] hover:bg-[#F7EFE2] text-sm font-bold cursor-pointer transition-colors"
              >
                <span>أضف مجموعات تدريبية جاهزة</span>
              </button>
            )}
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl bg-white shadow-soft p-12 text-center space-y-3">
          {favoritesOnly ? (
            <Heart className="w-10 h-10 text-[#FB7185] mx-auto" />
          ) : (
            <Layers className="w-10 h-10 text-[#94A3B8] mx-auto" />
          )}
          <p className="text-base font-bold text-[#0F172A]">
            {favoritesOnly ? "لا توجد بطاقات مفضلة مطابقة للبحث" : "لا توجد مجموعات مطابقة لبحثك"}
          </p>
          <p className="text-sm text-[#64748B]">
            {favoritesOnly
              ? "اضغط على أيقونة القلب في البطاقات لحفظ كلماتك المفضلة هنا."
              : "جرّب تغيير كلمة البحث أو المستوى، أو أنشئ مجموعة جديدة."}
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {filtered.map((col) => {
            const learned = col.cards.filter((c) => c.learned).length;
            const total = col.cards.length;
            const pct = total > 0 ? Math.round((learned / total) * 100) : 0;
            const autoOpen = favoritesOnly || Boolean(query.trim());
            const isExpanded = autoOpen || expandedId === col.id;

            return (
              <article
                key={col.id}
                className="rounded-3xl bg-white shadow-soft overflow-hidden flex flex-col"
              >
                <div className={`h-2 ${ACCENT_TOP[col.accent]}`} />
                <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs text-[#64748B] tabular-nums">
                          المستوى {col.level} · {total} بطاقات · {learned} محفوظة
                          {col.source === "pdf" ? " · PDF" : ""}
                        </p>
                        <h2 className="text-xl font-extrabold text-[#0F172A] mt-1">
                          {col.title}
                        </h2>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditCollection(col)}
                          aria-label={`تعديل مجموعة ${col.title}`}
                          className="w-9 h-9 rounded-xl text-[#64748B] hover:text-[#0F766E] hover:bg-[#14B8A6]/12 flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCollection(col.id)}
                          aria-label={`حذف مجموعة ${col.title}`}
                          className="w-9 h-9 rounded-xl text-[#94A3B8] hover:text-[#E11D48] hover:bg-[#FEF2F2] flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-[#475569] leading-relaxed">{col.description}</p>
                  </div>

                  {/* Progress */}
                  <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${ACCENT_TOP[col.accent]}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onStudyCollection(col.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F172A] text-white text-xs font-bold hover:bg-[#1E293B] cursor-pointer transition-colors"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>دراسة البطاقات</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuizCollection(col.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFF9F0] text-[#0F172A] hover:bg-[#F7EFE2] text-xs font-bold cursor-pointer transition-colors"
                    >
                      <BrainCircuit className="w-3.5 h-3.5 text-[#14B8A6]" />
                      <span>اختبار</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openAddCard(col)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-[#0F766E] hover:bg-[#14B8A6]/12 text-xs font-bold cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>إضافة كلمة</span>
                    </button>
                    {!autoOpen && (
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : col.id)}
                        className="mr-auto text-xs font-bold text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                      >
                        {isExpanded ? "إخفاء الكلمات" : "عرض الكلمات"}
                      </button>
                    )}
                  </div>

                  {/* Expandable Word List with Favorite, Audio, Edit & Delete */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="pt-4 mt-2 border-t border-[#0F172A]/8 divide-y divide-[#0F172A]/6 max-h-72 overflow-y-auto">
                          {col.visibleCards.length === 0 ? (
                            <p className="text-xs text-[#64748B] py-3">
                              لا توجد كلمات بعد. اضغط «إضافة كلمة» للبدء.
                            </p>
                          ) : (
                            col.visibleCards.map((card) => (
                              <div
                                key={card.id}
                                className="py-2.5 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0 flex-1">
                                  <p
                                    dir="ltr"
                                    lang="de"
                                    className="font-de text-sm font-extrabold text-[#0F172A] text-left truncate"
                                  >
                                    {formatGermanTerm(card.article, card.german)}
                                  </p>
                                  <p className="text-xs text-[#64748B] truncate">
                                    {card.arabic}
                                    {card.level ? ` · ${card.level}` : ""}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => onToggleFavorite(col.id, card.id)}
                                    aria-label={
                                      card.favorite ? "إزالة من المفضلة" : "إضافة إلى المفضلة"
                                    }
                                    className={`w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer transition-colors ${
                                      card.favorite
                                        ? "bg-[#FB7185]/18 text-[#E11D48]"
                                        : "bg-[#FFF9F0] text-[#94A3B8] hover:text-[#E11D48]"
                                    }`}
                                  >
                                    <Heart
                                      className={`w-3.5 h-3.5 ${card.favorite ? "fill-current" : ""}`}
                                    />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      speakGerman(formatGermanTerm(card.article, card.german))
                                    }
                                    aria-label={`استمع لنطق ${card.german}`}
                                    className="w-8 h-8 rounded-xl bg-[#FFF9F0] hover:bg-[#38BDF8]/18 text-[#0284C7] flex items-center justify-center cursor-pointer transition-colors"
                                  >
                                    <Volume2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditCard(col, card)}
                                    aria-label={`تعديل كلمة ${card.german}`}
                                    className="w-8 h-8 rounded-xl bg-[#FFF9F0] hover:bg-[#14B8A6]/18 text-[#0F766E] flex items-center justify-center cursor-pointer transition-colors"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteCard(col.id, card.id)}
                                    aria-label={`حذف كلمة ${card.german}`}
                                    className="w-8 h-8 rounded-xl bg-[#FFF9F0] hover:bg-[#FEF2F2] text-[#94A3B8] hover:text-[#E11D48] flex items-center justify-center cursor-pointer transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Collection Modal */}
      <AnimatePresence>
        {collectionModalMode && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCollectionModalMode(null)}
              className="absolute inset-0 bg-[#0F172A]/45 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleCollectionSubmit}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md rounded-3xl bg-[#FFFDF8] shadow-soft-lg p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-[#0F172A]">
                  {collectionModalMode === "edit" ? "تعديل المجموعة" : "إنشاء مجموعة جديدة"}
                </h2>
                <button
                  type="button"
                  onClick={() => setCollectionModalMode(null)}
                  aria-label="إغلاق"
                  className="w-9 h-9 rounded-full bg-[#FFF9F0] flex items-center justify-center text-[#475569] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div>
                <label className="block text-sm font-bold text-[#334155] mb-1">اسم المجموعة</label>
                <input
                  type="text"
                  required
                  value={colTitle}
                  onChange={(e) => setColTitle(e.target.value)}
                  placeholder="مثال: كلمات التسوق"
                  className="w-full h-11 px-4 rounded-2xl bg-white border border-[#0F172A]/12 text-sm focus:outline-none focus:border-[#14B8A6]"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#334155] mb-1">وصف مختصر</label>
                <input
                  type="text"
                  value={colDesc}
                  onChange={(e) => setColDesc(e.target.value)}
                  placeholder="مثال: مفردات السوبر ماركت والملابس"
                  className="w-full h-11 px-4 rounded-2xl bg-white border border-[#0F172A]/12 text-sm focus:outline-none focus:border-[#14B8A6]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-bold text-[#334155] mb-1">المستوى</label>
                  <select
                    value={colLevel}
                    onChange={(e) => setColLevel(e.target.value as CefrLevel)}
                    className="w-full h-11 px-3 rounded-2xl bg-white border border-[#0F172A]/12 text-sm font-bold"
                  >
                    {CEFR_OPTIONS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-[#334155] mb-1">لون المجموعة</label>
                  <select
                    value={colAccent}
                    onChange={(e) => setColAccent(e.target.value as Collection["accent"])}
                    className="w-full h-11 px-3 rounded-2xl bg-white border border-[#0F172A]/12 text-sm font-bold"
                  >
                    <option value="teal">تركوازي</option>
                    <option value="sky">أزرق سماوي</option>
                    <option value="yellow">أصفر مشمس</option>
                    <option value="coral">مرجاني</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full h-11 rounded-2xl bg-[#0F172A] text-white text-sm font-bold hover:bg-[#1E293B] cursor-pointer transition-colors"
              >
                {collectionModalMode === "edit" ? "حفظ التعديلات" : "حفظ المجموعة"}
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Add / Edit Card Modal */}
      <AnimatePresence>
        {cardModalState && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCardModalState(null)}
              className="absolute inset-0 bg-[#0F172A]/45 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleCardSubmit}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-[#FFFDF8] shadow-soft-lg p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-[#0F172A]">
                  {cardModalState.mode === "edit" ? "تعديل البطاقة" : "إضافة بطاقة جديدة"}
                </h2>
                <button
                  type="button"
                  onClick={() => setCardModalState(null)}
                  aria-label="إغلاق"
                  className="w-9 h-9 rounded-full bg-[#FFF9F0] flex items-center justify-center text-[#475569] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-sm font-bold text-[#334155] mb-1">الأداة</label>
                  <select
                    value={cardArticle}
                    onChange={(e) => setCardArticle(e.target.value as GermanArticle)}
                    dir="ltr"
                    className="w-full h-11 px-2.5 rounded-2xl bg-white border border-[#0F172A]/12 text-sm font-de font-bold"
                  >
                    <option value="">بدون</option>
                    <option value="der">der</option>
                    <option value="die">die</option>
                    <option value="das">das</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-bold text-[#334155] mb-1">الكلمة بالألمانية</label>
                  <input
                    type="text"
                    dir="ltr"
                    required
                    value={cardGerman}
                    onChange={(e) => setCardGerman(e.target.value)}
                    placeholder="Schule"
                    className="w-full h-11 px-4 rounded-2xl bg-white border border-[#0F172A]/12 text-sm font-de focus:outline-none focus:border-[#14B8A6]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-sm font-bold text-[#334155] mb-1">المعنى بالعربية</label>
                  <input
                    type="text"
                    required
                    value={cardArabic}
                    onChange={(e) => setCardArabic(e.target.value)}
                    placeholder="المدرسة"
                    className="w-full h-11 px-4 rounded-2xl bg-white border border-[#0F172A]/12 text-sm focus:outline-none focus:border-[#14B8A6]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-[#334155] mb-1">المستوى</label>
                  <select
                    value={cardLevel}
                    onChange={(e) => setCardLevel(e.target.value as CefrLevel)}
                    dir="ltr"
                    className="w-full h-11 px-2.5 rounded-2xl bg-white border border-[#0F172A]/12 text-sm font-de font-bold"
                  >
                    {CEFR_OPTIONS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-[#334155] mb-1">
                  ملاحظة نحوية مختصرة (اختياري)
                </label>
                <input
                  type="text"
                  value={cardGrammarNote}
                  onChange={(e) => setCardGrammarNote(e.target.value)}
                  placeholder="مثال: اسم مؤنث (die)، والجمع: die Schulen."
                  className="w-full h-11 px-4 rounded-2xl bg-white border border-[#0F172A]/12 text-sm focus:outline-none focus:border-[#14B8A6]"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#334155] mb-1">مثال بالألمانية (اختياري)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={cardExampleDe}
                  onChange={(e) => setCardExampleDe(e.target.value)}
                  placeholder="Die Schule beginnt um acht Uhr."
                  className="w-full h-11 px-4 rounded-2xl bg-white border border-[#0F172A]/12 text-sm font-de focus:outline-none focus:border-[#14B8A6]"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#334155] mb-1">ترجمة المثال (اختياري)</label>
                <input
                  type="text"
                  value={cardExampleAr}
                  onChange={(e) => setCardExampleAr(e.target.value)}
                  placeholder="تبدأ المدرسة الساعة الثامنة."
                  className="w-full h-11 px-4 rounded-2xl bg-white border border-[#0F172A]/12 text-sm focus:outline-none focus:border-[#14B8A6]"
                />
              </div>
              <label className="flex items-center gap-2 text-sm font-bold text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cardFavorite}
                  onChange={(e) => setCardFavorite(e.target.checked)}
                  className="w-4 h-4 accent-[#E11D48] rounded"
                />
                <span>إضافة هذه البطاقة إلى المفضلة</span>
              </label>
              <button
                type="submit"
                className="w-full h-11 rounded-2xl bg-[#14B8A6] text-white text-sm font-bold hover:bg-[#0F766E] cursor-pointer transition-colors"
              >
                {cardModalState.mode === "edit" ? "حفظ التعديلات" : "إضافة البطاقة"}
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
