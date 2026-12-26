import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Lightbulb,
  RotateCw,
  Volume2,
  Turtle,
  BrainCircuit,
} from "lucide-react";
import type { Collection, Flashcard } from "@/src/types";
import { formatGermanTerm, getArticleStyle, speakGerman } from "@/src/lib/speech";
import { OwlMascot } from "./OwlMascot";

interface FlashcardsViewProps {
  collections: Collection[];
  initialCollectionId: string | null;
  onSelectCollection: (id: string) => void;
  onToggleLearned: (collectionId: string, cardId: string, learned: boolean) => void;
  onToggleFavorite: (collectionId: string, cardId: string) => void;
  onStartQuiz: (collectionId?: string) => void;
}

const LEVEL_COLORS: Record<string, string> = {
  A1: "bg-[#38BDF8]/18 text-[#0284C7]",
  A2: "bg-[#14B8A6]/18 text-[#0F766E]",
  B1: "bg-[#FACC15]/30 text-[#A16207]",
  B2: "bg-[#FB7185]/18 text-[#E11D48]",
  C1: "bg-[#0F172A]/10 text-[#0F172A]",
  C2: "bg-[#0F172A] text-[#FACC15]",
};

export function FlashcardsView({
  collections,
  initialCollectionId,
  onSelectCollection,
  onToggleLearned,
  onToggleFavorite,
  onStartQuiz,
}: FlashcardsViewProps) {
  const [selectedId, setSelectedId] = useState<string>(
    initialCollectionId || collections[0]?.id || ""
  );
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    if (initialCollectionId && collections.some((c) => c.id === initialCollectionId)) {
      setSelectedId(initialCollectionId);
      setIndex(0);
      setFlipped(false);
    }
  }, [initialCollectionId, collections]);

  const activeCollection = useMemo(
    () => collections.find((c) => c.id === selectedId) || collections[0],
    [collections, selectedId]
  );

  const cards: Flashcard[] = activeCollection?.cards ?? [];
  const safeIndex = cards.length > 0 ? Math.min(index, cards.length - 1) : 0;
  const currentCard = cards[safeIndex];
  const learnedCount = cards.filter((c) => c.learned).length;
  const articleInfo = currentCard ? getArticleStyle(currentCard.article) : null;
  const cardLevel = currentCard?.level || activeCollection?.level || "A1";

  const goNext = () => {
    if (cards.length === 0) return;
    setFlipped(false);
    setIndex((prev) => (prev + 1) % cards.length);
  };

  const goPrev = () => {
    if (cards.length === 0) return;
    setFlipped(false);
    setIndex((prev) => (prev - 1 + cards.length) % cards.length);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((prev) => !prev);
      } else if (e.key === "ArrowLeft") {
        goNext();
      } else if (e.key === "ArrowRight") {
        goPrev();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (!activeCollection || cards.length === 0 || !currentCard) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <OwlMascot mood="studying" className="w-36 h-36 mx-auto" />
        <h2 className="text-2xl font-extrabold text-[#0F172A]">لا توجد بطاقات في هذه المجموعة بعد</h2>
        <p className="text-sm text-[#64748B]">اختر مجموعة أخرى أو أضف كلمات جديدة من صفحة المجموعات.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header & Deck Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">البطاقات التعليمية</h1>
          <p className="text-sm text-[#64748B] mt-1 tabular-nums">
            {activeCollection.title} · البطاقة {safeIndex + 1} من {cards.length} · محفوظة {learnedCount}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onStartQuiz(activeCollection.id)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#0F172A] text-white text-sm font-bold hover:bg-[#1E293B] cursor-pointer transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <BrainCircuit className="w-4 h-4" />
          <span>اختبر هذه المجموعة</span>
        </button>
      </div>

      {/* Collection Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {collections.map((col) => {
          const active = col.id === activeCollection.id;
          return (
            <button
              key={col.id}
              type="button"
              onClick={() => {
                setSelectedId(col.id);
                onSelectCollection(col.id);
                setIndex(0);
                setFlipped(false);
              }}
              className={`px-4 py-2 rounded-2xl text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? "bg-[#14B8A6] text-white shadow-soft"
                  : "bg-white text-[#475569] hover:bg-[#F7EFE2]"
              }`}
            >
              {col.title}
            </button>
          );
        })}
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-semibold text-[#64748B] tabular-nums">
          <span>مؤشر التقدم</span>
          <span>{Math.round(((safeIndex + 1) / cards.length) * 100)}%</span>
        </div>
        <div className="h-2.5 rounded-full bg-[#E2E8F0]/70 overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-[#14B8A6]"
            animate={{ width: `${Math.round(((safeIndex + 1) / cards.length) * 100)}%` }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      </div>

      {/* 3D Flip Card Stage */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${activeCollection.id}-${currentCard.id}`}
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 16 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="perspective-1200 w-full"
        >
          <div
            onClick={() => setFlipped((prev) => !prev)}
            role="button"
            tabIndex={0}
            aria-label={flipped ? "اضغط لإظهار الكلمة الألمانية" : "اضغط لقلب البطاقة وإظهار المعنى"}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                setFlipped((prev) => !prev);
              }
            }}
            className={`relative w-full min-h-[380px] sm:min-h-[410px] preserve-3d transition-transform duration-500 cursor-pointer ${
              flipped ? "rotate-y-180" : ""
            }`}
          >
            {/* Front Face (German LTR) */}
            <div className="absolute inset-0 backface-hidden rounded-[2rem] bg-white shadow-soft-lg p-6 sm:p-10 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    dir="ltr"
                    className={`font-de px-3 py-1 rounded-xl text-xs font-extrabold ${
                      LEVEL_COLORS[cardLevel] || LEVEL_COLORS.A1
                    }`}
                  >
                    {cardLevel}
                  </span>
                  <span className="text-xs font-semibold text-[#64748B]">
                    {currentCard.category}
                  </span>
                  {currentCard.learned && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#047857]">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>تم الحفظ</span>
                    </span>
                  )}
                </div>

                {/* Favorite Heart Toggle */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(activeCollection.id, currentCard.id);
                  }}
                  aria-label={currentCard.favorite ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}
                  aria-pressed={Boolean(currentCard.favorite)}
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center cursor-pointer transition-all active:scale-90 ${
                    currentCard.favorite
                      ? "bg-[#FB7185]/18 text-[#E11D48]"
                      : "bg-[#FFF9F0] text-[#94A3B8] hover:text-[#E11D48] hover:bg-[#FB7185]/10"
                  }`}
                >
                  <Heart className={`w-5 h-5 ${currentCard.favorite ? "fill-current" : ""}`} />
                </button>
              </div>

              <div className="flex flex-col items-center text-center gap-4 my-auto py-4">
                {articleInfo && (
                  <span className={`text-sm font-extrabold ${articleInfo.textClass}`}>
                    {articleInfo.label}
                  </span>
                )}
                <p
                  dir="ltr"
                  lang="de"
                  className="font-de text-4xl sm:text-6xl font-extrabold text-[#0F172A] tracking-tight"
                >
                  {currentCard.article && (
                    <span className={articleInfo?.textClass ?? "text-[#0284C7]"}>
                      {currentCard.article}{" "}
                    </span>
                  )}
                  {currentCard.german}
                </p>
                <p className="text-sm text-[#64748B]">
                  النطق التقريبي: {currentCard.pronunciation}
                </p>

                <div
                  className="flex items-center gap-2.5 pt-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() =>
                      speakGerman(formatGermanTerm(currentCard.article, currentCard.german))
                    }
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#38BDF8]/18 text-[#0284C7] hover:bg-[#38BDF8]/28 text-sm font-bold cursor-pointer transition-colors"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>استمع للنطق</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      speakGerman(formatGermanTerm(currentCard.article, currentCard.german), {
                        rate: 0.65,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#F7EFE2] text-[#475569] hover:bg-[#EDE1CF] text-sm font-bold cursor-pointer transition-colors"
                  >
                    <Turtle className="w-4 h-4" />
                    <span>بطيء</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[#94A3B8]">
                <RotateCw className="w-3.5 h-3.5" />
                <span>اضغط على البطاقة أو زر المسافة لإظهار المعنى والقاعدة</span>
              </div>
            </div>

            {/* Back Face (Arabic Meaning + Grammar Note + Example) */}
            <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-[2rem] bg-[#0F172A] text-white shadow-soft-lg p-6 sm:p-9 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#94A3B8]">المعنى والشرح</span>
                  <span
                    dir="ltr"
                    className="font-de text-xs font-extrabold text-[#FACC15]"
                  >
                    · {cardLevel}
                  </span>
                </div>
                <span dir="ltr" lang="de" className="font-de text-sm font-bold text-[#38BDF8]">
                  {formatGermanTerm(currentCard.article, currentCard.german)}
                </span>
              </div>

              <div className="space-y-4 my-auto py-3 text-center">
                <p className="text-3xl sm:text-4xl font-extrabold text-[#FACC15]">
                  {currentCard.arabic}
                </p>

                {/* Short Grammar Explanation Note */}
                {currentCard.grammarNote && (
                  <div className="max-w-xl mx-auto rounded-2xl bg-[#14B8A6]/18 border border-[#14B8A6]/30 px-4 py-3 text-right flex items-start gap-2.5">
                    <Lightbulb className="w-4 h-4 text-[#FACC15] shrink-0 mt-0.5" />
                    <div className="text-xs sm:text-sm leading-relaxed text-[#E2E8F0]">
                      <span className="font-extrabold text-[#5EEAD4]">ملاحظة نحوية: </span>
                      <span>{currentCard.grammarNote}</span>
                    </div>
                  </div>
                )}

                <div className="max-w-xl mx-auto rounded-2xl bg-white/8 p-4 sm:p-5 space-y-1.5">
                  <p dir="ltr" lang="de" className="font-de text-base sm:text-lg text-white leading-relaxed">
                    {currentCard.exampleDe}
                  </p>
                  <p className="text-sm text-[#CBD5E1]">{currentCard.exampleAr}</p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakGerman(currentCard.exampleDe, { rate: 0.9 });
                    }}
                    className="inline-flex items-center gap-1.5 mt-2 px-3.5 py-1.5 rounded-xl bg-white/12 hover:bg-white/22 text-xs font-bold text-white cursor-pointer transition-colors"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>اسمع المثال</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 text-xs text-[#94A3B8]">
                <RotateCw className="w-3.5 h-3.5" />
                <span>اضغط للعودة إلى الكلمة الألمانية</span>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Learning Actions & Navigation Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={goPrev}
            aria-label="البطاقة السابقة"
            className="w-12 h-12 rounded-2xl bg-white shadow-soft hover:shadow-card-hover flex items-center justify-center text-[#0F172A] cursor-pointer transition-all"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <span className="text-sm font-bold text-[#475569] px-1 tabular-nums">
            {safeIndex + 1} / {cards.length}
          </span>
          <button
            type="button"
            onClick={goNext}
            aria-label="البطاقة التالية"
            className="w-12 h-12 rounded-2xl bg-white shadow-soft hover:shadow-card-hover flex items-center justify-center text-[#0F172A] cursor-pointer transition-all"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => {
              onToggleLearned(activeCollection.id, currentCard.id, false);
              goNext();
            }}
            className="flex-1 sm:flex-initial px-6 py-3 rounded-2xl bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] text-sm font-bold cursor-pointer transition-colors"
          >
            تحتاج مراجعة
          </button>
          <button
            type="button"
            onClick={() => {
              onToggleLearned(activeCollection.id, currentCard.id, true);
              goNext();
            }}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#10B981] text-white hover:bg-[#059669] text-sm font-bold cursor-pointer transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>تم الحفظ!</span>
          </button>
        </div>
      </div>
    </div>
  );
}
