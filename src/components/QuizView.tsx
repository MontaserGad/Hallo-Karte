import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  XCircle,
  Volume2,
  RotateCcw,
  ArrowLeft,
  Flame,
  Trophy,
} from "lucide-react";
import type { Collection, Flashcard } from "@/src/types";
import { formatGermanTerm, speakGerman } from "@/src/lib/speech";
import { OwlMascot } from "./OwlMascot";

interface QuizViewProps {
  collections: Collection[];
  initialCollectionId: string | null;
  totalScore: number;
  onScoreDelta: (delta: number) => void;
  onQuizComplete: (params: { correct: number; wrong: number; total: number }) => void;
  onBackToDashboard: () => void;
}

interface QuizQuestion {
  target: Flashcard;
  options: Flashcard[];
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuestions(pool: Flashcard[], allCards: Flashcard[], limit = 8): QuizQuestion[] {
  const source = shuffleArray(pool).slice(0, Math.min(limit, pool.length));
  return source.map((target) => {
    const distractors = shuffleArray(
      allCards.filter((c) => c.id !== target.id && c.arabic !== target.arabic)
    ).slice(0, 3);
    return {
      target,
      options: shuffleArray([target, ...distractors]),
    };
  });
}

export function QuizView({
  collections,
  initialCollectionId,
  totalScore,
  onScoreDelta,
  onQuizComplete,
  onBackToDashboard,
}: QuizViewProps) {
  const [scope, setScope] = useState<string>(initialCollectionId || "all");
  const [roundKey, setRoundKey] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [sessionScore, setSessionScore] = useState(0);
  const [lastDelta, setLastDelta] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);

  const allCards = useMemo(() => collections.flatMap((c) => c.cards), [collections]);

  const questions = useMemo(() => {
    const pool =
      scope === "all"
        ? allCards
        : collections.find((c) => c.id === scope)?.cards ?? allCards;
    return buildQuestions(pool, allCards, 8);
    // roundKey forces a fresh shuffle on restart
  }, [scope, collections, allCards, roundKey]);

  const currentQuestion = questions[currentIndex];
  const answered = selectedId !== null;
  const isCurrentCorrect = Boolean(currentQuestion && selectedId === currentQuestion.target.id);

  const restartQuiz = (newScope = scope) => {
    setScope(newScope);
    setRoundKey((k) => k + 1);
    setCurrentIndex(0);
    setSelectedId(null);
    setCorrectCount(0);
    setWrongCount(0);
    setSessionScore(0);
    setLastDelta(null);
    setStreak(0);
    setFinished(false);
  };

  const handleSelectOption = (optionId: string) => {
    if (answered || !currentQuestion) return;
    setSelectedId(optionId);
    if (optionId === currentQuestion.target.id) {
      setCorrectCount((prev) => prev + 1);
      setStreak((prev) => prev + 1);
      setSessionScore((prev) => prev + 50);
      setLastDelta(50);
      onScoreDelta(50);
    } else {
      setWrongCount((prev) => prev + 1);
      setStreak(0);
      setSessionScore((prev) => Math.max(0, prev - 10));
      setLastDelta(-10);
      onScoreDelta(-10);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 >= questions.length) {
      onQuizComplete({
        correct: correctCount,
        wrong: wrongCount,
        total: questions.length,
      });
      setFinished(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setSelectedId(null);
      setLastDelta(null);
    }
  };

  if (allCards.length < 4) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <OwlMascot mood="studying" className="w-36 h-36 mx-auto" />
        <h2 className="text-2xl font-extrabold text-[#0F172A]">نحتاج 4 بطاقات على الأقل للاختبار</h2>
        <p className="text-sm text-[#64748B]">أضف المزيد من البطاقات إلى مجموعاتك ثم عد للاختبار.</p>
      </div>
    );
  }

  if (finished) {
    const accuracy = Math.round((correctCount / questions.length) * 100);
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-2xl mx-auto px-4 py-10"
      >
        <div className="rounded-[2.25rem] bg-white shadow-soft-lg p-8 sm:p-10 text-center space-y-6">
          <OwlMascot
            mood={accuracy >= 60 ? "celebrating" : "happy"}
            className="w-44 h-44 mx-auto"
          />

          <div className="space-y-2">
            <h1 className="text-3xl font-extrabold text-[#0F172A]">
              {accuracy >= 80
                ? "ممتاز يا بطل!"
                : accuracy >= 50
                  ? "عمل رائع جداً!"
                  : "بداية قوية، جرّب مرة أخرى!"}
            </h1>
            <p className="text-sm sm:text-base text-[#475569] tabular-nums">
              أنهيت الاختبار بدقة {accuracy}% · مجموعك الكلي الآن {totalScore} نقطة
            </p>
          </div>

          {/* Summary KPI Grid: Final Score, Accuracy %, Correct, Wrong */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-[#FEF9C3] p-4">
              <p className="text-xs font-semibold text-[#A16207]">النتيجة النهائية</p>
              <p className="font-de text-2xl sm:text-3xl font-extrabold text-[#854D0E] tabular-nums mt-1">
                {sessionScore}
              </p>
            </div>
            <div className="rounded-2xl bg-[#38BDF8]/18 p-4">
              <p className="text-xs font-semibold text-[#0284C7]">نسبة الدقة</p>
              <p className="font-de text-2xl sm:text-3xl font-extrabold text-[#0369A1] tabular-nums mt-1">
                {accuracy}%
              </p>
            </div>
            <div className="rounded-2xl bg-[#ECFDF5] p-4">
              <p className="text-xs font-semibold text-[#047857]">إجابات صحيحة</p>
              <p className="font-de text-2xl sm:text-3xl font-extrabold text-[#065F46] tabular-nums mt-1">
                {correctCount}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FEF2F2] p-4">
              <p className="text-xs font-semibold text-[#B91C1C]">إجابات خاطئة</p>
              <p className="font-de text-2xl sm:text-3xl font-extrabold text-[#991B1B] tabular-nums mt-1">
                {wrongCount}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => restartQuiz(scope)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#0F172A] text-white text-sm font-bold hover:bg-[#1E293B] cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة الاختبار</span>
            </button>
            <button
              type="button"
              onClick={onBackToDashboard}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#F7EFE2] text-[#0F172A] hover:bg-[#EDE1CF] text-sm font-bold cursor-pointer transition-colors"
            >
              <span>العودة للوحة التحكم</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">اختبار المفردات</h1>
          <p className="text-sm text-[#64748B] mt-1 tabular-nums">
            السؤال {currentIndex + 1} من {questions.length} · صح {correctCount} · خطأ {wrongCount}
          </p>
        </div>

        <div className="flex items-center gap-4 text-sm font-extrabold tabular-nums">
          <span className="inline-flex items-center gap-1.5 text-[#A16207]">
            <Trophy className="w-4 h-4 text-[#EAB308]" />
            <span>النقاط: {sessionScore}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#E11D48]">
            <Flame className="w-4 h-4" />
            <span>متتالي: {streak}</span>
          </span>
        </div>
      </div>

      {/* Scope Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => restartQuiz("all")}
          className={`px-4 py-2 rounded-2xl text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            scope === "all" ? "bg-[#0F172A] text-white" : "bg-white text-[#475569] hover:bg-[#F7EFE2]"
          }`}
        >
          جميع المجموعات
        </button>
        {collections.map((col) => (
          <button
            key={col.id}
            type="button"
            onClick={() => restartQuiz(col.id)}
            className={`px-4 py-2 rounded-2xl text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              scope === col.id
                ? "bg-[#14B8A6] text-white"
                : "bg-white text-[#475569] hover:bg-[#F7EFE2]"
            }`}
          >
            {col.title}
          </button>
        ))}
      </div>

      {/* Progress */}
      <div className="h-2.5 rounded-full bg-[#E2E8F0]/70 overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-[#38BDF8]"
          animate={{ width: `${Math.round(((currentIndex + 1) / questions.length) * 100)}%` }}
          transition={{ duration: 0.25 }}
        />
      </div>

      {/* Question Card */}
      {currentQuestion && (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${roundKey}-${currentIndex}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{
              opacity: 1,
              y: 0,
              x: answered && !isCurrentCorrect ? [0, -8, 8, -5, 5, 0] : 0,
              scale: answered && isCurrentCorrect ? [1, 1.015, 1] : 1,
            }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
            className={`relative rounded-[2rem] bg-white shadow-soft-lg p-6 sm:p-9 space-y-7 border-2 transition-colors duration-300 ${
              answered
                ? isCurrentCorrect
                  ? "border-[#10B981]/50"
                  : "border-[#EF4444]/50"
                : "border-transparent"
            }`}
          >
            {/* Animated Points Delta Pop */}
            <AnimatePresence>
              {lastDelta !== null && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.85 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className={`absolute top-5 left-5 font-de text-lg font-extrabold tabular-nums ${
                    lastDelta > 0 ? "text-[#059669]" : "text-[#DC2626]"
                  }`}
                >
                  {lastDelta > 0 ? `+${lastDelta}` : `${lastDelta}`}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="text-center space-y-3">
              <p className="text-sm font-semibold text-[#64748B]">ما المعنى الصحيح لهذه الكلمة؟</p>
              <div className="flex items-center justify-center gap-3 flex-wrap">
                <p
                  dir="ltr"
                  lang="de"
                  className="font-de text-3xl sm:text-5xl font-extrabold text-[#0F172A]"
                >
                  {formatGermanTerm(currentQuestion.target.article, currentQuestion.target.german)}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    speakGerman(
                      formatGermanTerm(currentQuestion.target.article, currentQuestion.target.german)
                    )
                  }
                  aria-label="استمع لنطق الكلمة"
                  className="w-11 h-11 rounded-2xl bg-[#38BDF8]/18 text-[#0284C7] hover:bg-[#38BDF8]/28 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-[#94A3B8]">
                النطق التقريبي: {currentQuestion.target.pronunciation}
              </p>
            </div>

            {/* 4 Arabic Answer Options */}
            <div className="grid sm:grid-cols-2 gap-3.5">
              {currentQuestion.options.map((opt) => {
                const isSelected = selectedId === opt.id;
                const isRightOption = opt.id === currentQuestion.target.id;

                let stateClasses =
                  "bg-[#FFF9F0] hover:bg-[#F7EFE2] text-[#0F172A] border border-transparent";
                if (answered) {
                  if (isRightOption) {
                    stateClasses = "bg-[#ECFDF5] text-[#065F46] border border-[#10B981]";
                  } else if (isSelected && !isRightOption) {
                    stateClasses = "bg-[#FEF2F2] text-[#991B1B] border border-[#EF4444]";
                  } else {
                    stateClasses = "bg-[#F8FAFC] text-[#94A3B8] border border-transparent opacity-70";
                  }
                }

                return (
                  <motion.button
                    key={opt.id}
                    type="button"
                    disabled={answered}
                    whileTap={!answered ? { scale: 0.98 } : undefined}
                    onClick={() => handleSelectOption(opt.id)}
                    className={`w-full min-h-[60px] px-5 py-3.5 rounded-2xl text-base font-bold flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default transition-all ${stateClasses}`}
                  >
                    <span className="text-right">{opt.arabic}</span>
                    {answered && isRightOption && (
                      <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0" />
                    )}
                    {answered && isSelected && !isRightOption && (
                      <XCircle className="w-5 h-5 text-[#EF4444] shrink-0" />
                    )}
                  </motion.button>
                );
              })}
            </div>

            {/* Animated Feedback Banner with Exact Required Messages */}
            {answered && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.25 }}
                className={`rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isCurrentCorrect ? "bg-[#ECFDF5] text-[#065F46]" : "bg-[#FEF2F2] text-[#991B1B]"
                }`}
              >
                <div className="space-y-1">
                  <p className="text-base font-extrabold flex items-center gap-2">
                    {isCurrentCorrect ? (
                      <>
                        <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0" />
                        <span>أحسنت! إجابة صحيحة يا بطل! 🎉</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5 text-[#EF4444] shrink-0" />
                        <span>حاول من جديد يا بطل 💪</span>
                      </>
                    )}
                  </p>
                  <p className="text-xs sm:text-sm opacity-90">
                    {isCurrentCorrect
                      ? "+50 نقطة أُضيفت إلى رصيدك"
                      : `-10 نقاط (الحد الأدنى 0) · المعنى الصحيح: ${currentQuestion.target.arabic}`}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] text-white text-sm font-bold hover:bg-[#1E293B] cursor-pointer shrink-0 transition-colors"
                >
                  <span>{currentIndex + 1 >= questions.length ? "عرض النتيجة" : "التالي"}</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
