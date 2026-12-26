import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  BookOpenCheck,
  FileUp,
  Layers,
  RefreshCw,
  Target,
  Trophy,
  Volume2,
  BrainCircuit,
} from "lucide-react";
import type { Collection, Flashcard, ProgressState, UserProfile } from "@/src/types";
import { formatGermanTerm, getArticleStyle, speakGerman } from "@/src/lib/speech";
import { OwlMascot } from "./OwlMascot";

interface DashboardProps {
  user: UserProfile | null;
  collections: Collection[];
  progress: ProgressState;
  wordOfTheDay: Flashcard;
  onShuffleWord: () => void;
  onOpenUpload: () => void;
  onOpenCollections: () => void;
  onImportStarterDecks?: () => void;
  onStartQuiz: (collectionId?: string) => void;
  onStudyCollection: (collectionId: string) => void;
  onOpenAuth: () => void;
}

const ACCENT_SURFACE: Record<Collection["accent"], { dot: string; bar: string; bg: string; text: string }> = {
  sky: { dot: "bg-[#38BDF8]", bar: "bg-[#38BDF8]", bg: "bg-[#38BDF8]/15", text: "text-[#0284C7]" },
  teal: { dot: "bg-[#14B8A6]", bar: "bg-[#14B8A6]", bg: "bg-[#14B8A6]/15", text: "text-[#0F766E]" },
  yellow: { dot: "bg-[#FACC15]", bar: "bg-[#EAB308]", bg: "bg-[#FACC15]/25", text: "text-[#A16207]" },
  coral: { dot: "bg-[#FB7185]", bar: "bg-[#FB7185]", bg: "bg-[#FB7185]/15", text: "text-[#E11D48]" },
};

export function Dashboard({
  user,
  collections,
  progress,
  wordOfTheDay,
  onShuffleWord,
  onOpenUpload,
  onOpenCollections,
  onImportStarterDecks,
  onStartQuiz,
  onStudyCollection,
  onOpenAuth,
}: DashboardProps) {
  const [speaking, setSpeaking] = useState(false);

  const totalCards = collections.reduce((sum, col) => sum + col.cards.length, 0);
  const learnedCards = collections.reduce(
    (sum, col) => sum + col.cards.filter((c) => c.learned).length,
    0
  );
  const dailyGoal = user?.dailyGoal ?? 10;
  const goalPct = Math.min(100, Math.round((progress.todayLearned / dailyGoal) * 100));
  const articleInfo = getArticleStyle(wordOfTheDay.article);
  const displayName = user?.name ?? "صديقنا";

  const handleSpeakWord = () => {
    setSpeaking(true);
    speakGerman(formatGermanTerm(wordOfTheDay.article, wordOfTheDay.german), {
      onEnd: () => setSpeaking(false),
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Welcome Banner */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="rounded-[2rem] bg-white shadow-soft p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
      >
        <div className="flex items-center gap-5">
          <div className="hidden sm:block shrink-0">
            <OwlMascot mood="happy" className="w-24 h-24" />
          </div>
          <div className="space-y-1.5">
            <p dir="ltr" lang="de" className="font-de text-sm font-extrabold text-[#0F766E]">
              Hallo, schön dich zu sehen!
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
              أهلاً يا {displayName}
            </h1>
            <p className="text-sm sm:text-[15px] text-[#475569]">
              {progress.todayLearned >= dailyGoal
                ? "أحسنت! حققت هدفك اليومي بالكامل، يمكنك متابعة المراجعة أو خوض اختبار."
                : `متبقي ${Math.max(0, dailyGoal - progress.todayLearned)} كلمات لتحقق هدفك اليومي.`}
            </p>
            {!user && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="text-xs font-bold text-[#0284C7] hover:underline pt-1 cursor-pointer"
              >
                سجّل دخولك لحفظ ملفك الشخصي ومستواك
              </button>
            )}
          </div>
        </div>

        {/* Total Score Highlight */}
        <div className="w-full md:w-auto flex items-center gap-4 px-5 py-4 rounded-2xl bg-[#FFF9F0] shrink-0">
          <div className="w-12 h-12 rounded-2xl bg-[#FACC15] text-[#0F172A] flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#64748B]">مجموع النقاط</p>
            <p className="font-de text-2xl font-extrabold text-[#0F172A] tabular-nums">
              {progress.totalScore}
              <span className="font-arabic text-xs font-bold text-[#64748B] mr-1.5">نقطة</span>
            </p>
          </div>
        </div>
      </motion.section>

      {/* Progress KPIs & Daily Goal Row */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Daily Goal Progress Bar */}
        <div className="sm:col-span-2 lg:col-span-1 rounded-3xl bg-white shadow-soft p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-[#475569]">الهدف اليومي</p>
              <p className="font-de text-2xl font-extrabold text-[#0F172A] tabular-nums mt-1">
                {progress.todayLearned} / {dailyGoal}
                <span className="font-arabic text-xs font-semibold text-[#64748B] mr-1.5">
                  كلمات
                </span>
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#14B8A6]/15 text-[#0F766E] flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="h-3 rounded-full bg-[#F1F5F9] overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${goalPct}%` }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className={`h-full rounded-full ${goalPct >= 100 ? "bg-[#10B981]" : "bg-[#14B8A6]"}`}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-[#64748B] tabular-nums">
              <span>التقدم اليوم</span>
              <span>{goalPct}%</span>
            </div>
          </div>
        </div>

        {/* Learned Words */}
        <div className="rounded-3xl bg-white shadow-soft p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-[#475569]">الكلمات المتعلَّمة</p>
              <p className="font-de text-2xl font-extrabold text-[#0F172A] tabular-nums mt-1">
                {learnedCards}
                <span className="font-arabic text-xs font-semibold text-[#64748B] mr-1.5">
                  من أصل {totalCards}
                </span>
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#38BDF8]/18 text-[#0284C7] flex items-center justify-center">
              <BookOpenCheck className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-[#64748B] tabular-nums">
            {totalCards > 0 ? Math.round((learnedCards / totalCards) * 100) : 0}% من مكتبة بطاقاتك الحالية
          </p>
        </div>

        {/* Best Quiz Accuracy */}
        <div className="rounded-3xl bg-white shadow-soft p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-[#475569]">الاختبارات المكتملة</p>
              <p className="font-de text-2xl font-extrabold text-[#0F172A] tabular-nums mt-1">
                {progress.quizzesCompleted}
                <span className="font-arabic text-xs font-semibold text-[#64748B] mr-1.5">
                  اختبارات
                </span>
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#FB7185]/15 text-[#E11D48] flex items-center justify-center">
              <BrainCircuit className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-[#64748B] tabular-nums">
            أفضل دقة محققة · {progress.bestQuizAccuracy}%
          </p>
        </div>
      </section>

      {/* Word of the Day Card */}
      <section className="rounded-[2rem] bg-[#0F172A] text-white shadow-soft-lg p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-4 flex-1">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm font-bold text-[#FACC15]">كلمة اليوم · Wort des Tages</p>
              <button
                type="button"
                onClick={onShuffleWord}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#CBD5E1] hover:text-white cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>كلمة أخرى</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <span
                dir="ltr"
                lang="de"
                className="font-de text-4xl sm:text-5xl font-extrabold tracking-tight text-white"
              >
                {wordOfTheDay.article ? `${wordOfTheDay.article} ` : ""}
                {wordOfTheDay.german}
              </span>
              {articleInfo && (
                <span className="text-sm font-semibold text-[#94A3B8]">{articleInfo.label}</span>
              )}
            </div>

            <div className="space-y-1">
              <p className="text-xl font-bold text-[#F8FAFC]">{wordOfTheDay.arabic}</p>
              <p className="text-xs text-[#94A3B8]">النطق التقريبي: {wordOfTheDay.pronunciation}</p>
            </div>

            <div className="pt-3 border-t border-white/12 space-y-1">
              <p dir="ltr" lang="de" className="font-de text-base text-[#E2E8F0] text-left">
                {wordOfTheDay.exampleDe}
              </p>
              <p className="text-sm text-[#94A3B8]">{wordOfTheDay.exampleAr}</p>
            </div>
          </div>

          <div className="flex lg:flex-col items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleSpeakWord}
              className={`w-16 h-16 rounded-3xl flex items-center justify-center cursor-pointer transition-all active:scale-95 ${
                speaking
                  ? "bg-[#14B8A6] text-white scale-105"
                  : "bg-[#FACC15] text-[#0F172A] hover:bg-[#FDE047]"
              }`}
              aria-label={`استمع لنطق ${wordOfTheDay.german}`}
            >
              <Volume2 className="w-7 h-7" />
            </button>
            <button
              type="button"
              onClick={() => speakGerman(wordOfTheDay.exampleDe, { rate: 0.88 })}
              className="px-4 py-2 rounded-2xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer transition-colors whitespace-nowrap"
            >
              اسمع الجملة
            </button>
          </div>
        </div>
      </section>

      {/* 3 Quick Action Cards */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold text-[#0F172A]">إجراءات سريعة</h2>
        <div className="grid md:grid-cols-3 gap-5">
          <button
            type="button"
            onClick={onOpenUpload}
            className="group text-right rounded-3xl bg-white shadow-soft hover:shadow-card-hover p-6 flex flex-col gap-4 cursor-pointer transition-all active:scale-[0.99]"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#38BDF8]/18 text-[#0284C7] flex items-center justify-center">
              <FileUp className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-[#0F172A] flex items-center justify-between">
                <span>ارفع ملف PDF</span>
                <ArrowLeft className="w-4 h-4 text-[#94A3B8] group-hover:text-[#0284C7] group-hover:-translate-x-1 transition-all" />
              </h3>
              <p className="text-sm text-[#64748B] leading-relaxed">
                ولّد بطاقات ألمانية-عربية تلقائياً من مذكراتك أو نصوصك.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenCollections}
            className="group text-right rounded-3xl bg-white shadow-soft hover:shadow-card-hover p-6 flex flex-col gap-4 cursor-pointer transition-all active:scale-[0.99]"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#14B8A6]/18 text-[#0F766E] flex items-center justify-center">
              <Layers className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-[#0F172A] flex items-center justify-between">
                <span>مجموعاتي</span>
                <ArrowLeft className="w-4 h-4 text-[#94A3B8] group-hover:text-[#0F766E] group-hover:-translate-x-1 transition-all" />
              </h3>
              <p className="text-sm text-[#64748B] leading-relaxed">
                تصفح {collections.length} مجموعات، أضف كلمات جديدة، أو ابدأ المراجعة.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onStartQuiz()}
            className="group text-right rounded-3xl bg-white shadow-soft hover:shadow-card-hover p-6 flex flex-col gap-4 cursor-pointer transition-all active:scale-[0.99]"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#FB7185]/18 text-[#E11D48] flex items-center justify-center">
              <BrainCircuit className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-[#0F172A] flex items-center justify-between">
                <span>ابدأ الاختبار</span>
                <ArrowLeft className="w-4 h-4 text-[#94A3B8] group-hover:text-[#E11D48] group-hover:-translate-x-1 transition-all" />
              </h3>
              <p className="text-sm text-[#64748B] leading-relaxed">
                تحدّ نفسك باختبار اختيار من متعدد واجمع نقاطاً إضافية.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Active Collections Preview */}
      <section className="space-y-4 pb-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-[#0F172A]">تابع من حيث توقفت</h2>
          {collections.length > 0 && (
            <button
              type="button"
              onClick={onOpenCollections}
              className="text-sm font-bold text-[#0F766E] hover:underline cursor-pointer"
            >
              عرض الكل
            </button>
          )}
        </div>

        {collections.length === 0 ? (
          <div className="rounded-3xl bg-white shadow-soft p-8 sm:p-10 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#38BDF8]/15 text-[#0284C7] mx-auto flex items-center justify-center">
              <Layers className="w-7 h-7" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="text-lg font-extrabold text-[#0F172A]">
                مكتبتك الشخصية فارغة حالياً
              </h3>
              <p className="text-sm text-[#64748B] leading-relaxed">
                لا تظهر هنا إلا المجموعات التي أنشأتها أو رفعتها بنفسك. ابدأ برفع أول ملف PDF أو
                أضف مجموعات تدريبية جاهزة للتجربة.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenUpload}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#0F172A] text-white text-sm font-bold hover:bg-[#1E293B] cursor-pointer transition-colors"
              >
                <FileUp className="w-4 h-4" />
                <span>ارفع أول ملف PDF</span>
              </button>
              {onImportStarterDecks && (
                <button
                  type="button"
                  onClick={onImportStarterDecks}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#14B8A6]/15 text-[#0F766E] hover:bg-[#14B8A6]/25 text-sm font-bold cursor-pointer transition-colors"
                >
                  <span>أضف مجموعات تدريبية جاهزة</span>
                </button>
              )}
            </div>
          </div>
        ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {collections.slice(0, 4).map((col) => {
            const done = col.cards.filter((c) => c.learned).length;
            const total = col.cards.length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            const style = ACCENT_SURFACE[col.accent];
            return (
              <div
                key={col.id}
                className="rounded-3xl bg-white shadow-soft p-5 flex items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1 space-y-2.5">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#64748B] tabular-nums">
                      <span>المستوى {col.level}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {done}/{total} محفوظة
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-[#0F172A] truncate mt-0.5">
                      {col.title}
                    </h3>
                  </div>
                  <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${style.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onStudyCollection(col.id)}
                  className={`px-4 py-2.5 rounded-2xl text-sm font-bold shrink-0 cursor-pointer transition-opacity hover:opacity-85 ${style.bg} ${style.text}`}
                >
                  دراسة
                </button>
              </div>
            );
          })}
        </div>
        )}
      </section>
    </div>
  );
}
