import { motion } from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  FileUp,
  Headphones,
  Layers,
  Trophy,
  Volume2,
  Wand2,
} from "lucide-react";
import { OFFICIAL_LOGO_PATH, OwlMascot } from "./OwlMascot";
import { speakGerman } from "@/src/lib/speech";

interface LandingPageProps {
  onEnterDashboard: () => void;
  onOpenUpload: () => void;
  onOpenQuiz: () => void;
  totalCards: number;
  collectionCount: number;
}

const STEPS = [
  {
    number: "01",
    title: "ارفع ملف PDF",
    description: "أضف ملخص الدرس أو قائمة الكلمات بصيغة PDF أو الصق النص الألماني مباشرة.",
    icon: FileUp,
    accentBg: "bg-[#38BDF8]/18",
    accentText: "text-[#0284C7]",
  },
  {
    number: "02",
    title: "حوّله إلى بطاقات ذكية",
    description: "تُستخرج الكلمات تلقائياً مع أداة التعريف والمعنى العربي والنطق وجملة مثال.",
    icon: Wand2,
    accentBg: "bg-[#14B8A6]/18",
    accentText: "text-[#0F766E]",
  },
  {
    number: "03",
    title: "تعلّم واختبر نفسك",
    description: "اقلب البطاقات، اسمع النطق الألماني الصحيح، وخض اختبارات سريعة لتثبيت الحفظ.",
    icon: Trophy,
    accentBg: "bg-[#FACC15]/30",
    accentText: "text-[#A16207]",
  },
];

const HIGHLIGHTS = [
  {
    title: "ألوان واضحة لأدوات التعريف",
    description: "تمييز تلقائي لمذكر der بالأزرق، ومؤنث die بالمرجاني، ومحايد das بالتركوازي.",
    icon: Layers,
    color: "text-[#0284C7]",
    tint: "bg-[#38BDF8]/12",
  },
  {
    title: "نطق ألماني فوري",
    description: "استمع لكل كلمة وجملة بسرعة عادية أو بطيئة لتحسين السمع والنطق السليم.",
    icon: Headphones,
    color: "text-[#0F766E]",
    tint: "bg-[#14B8A6]/12",
  },
  {
    title: "مراجعات ومجموعات مرتبة",
    description: "نظم دروسك في مجموعات حسب المستوى وتابع هدفك اليومي دون تشتيت.",
    icon: BookOpen,
    color: "text-[#E11D48]",
    tint: "bg-[#FB7185]/12",
  },
];

export function LandingPage({
  onEnterDashboard,
  onOpenUpload,
  onOpenQuiz,
  totalCards,
  collectionCount,
}: LandingPageProps) {
  return (
    <div className="bg-cream-dots">
      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Copy Column */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            <p
              dir="ltr"
              lang="de"
              className="font-de text-base font-extrabold text-[#0F766E] tracking-wide"
            >
              Deutsch lernen macht Spaß!
            </p>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-[#0F172A] leading-[1.18]">
              اتعلم الألماني بطريقة ممتعة وسهلة
            </h1>

            <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-xl">
              منصة <span dir="ltr" lang="de" className="font-de font-bold text-[#0F172A]">Hallo Karte</span> تحوّل
              ملفاتك الدراسية إلى بطاقات تفاعلية واختبارات سريعة مع نطق ألماني واضح وتمييز لأدوات
              التعريف، لتتذكر الكلمات بثقة كل يوم.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={onEnterDashboard}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-[#0F172A] text-white text-base font-bold hover:bg-[#1E293B] shadow-soft transition-all cursor-pointer active:scale-[0.98] whitespace-nowrap"
              >
                <span>ادخل لوحة التحكم</span>
                <ArrowLeft className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={onOpenUpload}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-white text-[#0F172A] text-base font-bold shadow-soft hover:shadow-card-hover transition-all cursor-pointer active:scale-[0.98] whitespace-nowrap"
              >
                <FileUp className="w-5 h-5 text-[#14B8A6]" />
                <span>ارفع ملف PDF</span>
              </button>
            </div>

            {/* Quiet unboxed summary metadata */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 text-sm text-[#64748B] tabular-nums">
              <span>{collectionCount} مجموعات جاهزة</span>
              <span aria-hidden="true">·</span>
              <span>{totalCards} بطاقة تعليمية</span>
              <span aria-hidden="true">·</span>
              <span>مستويات A1 إلى B2</span>
            </div>
          </motion.div>

          {/* Visual Mascot Column */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 relative flex items-center justify-center min-h-[340px] sm:min-h-[410px]"
          >
            {/* Warm stage card */}
            <div className="relative w-full max-w-md rounded-[2.5rem] bg-white shadow-soft-lg p-5 sm:p-6 flex flex-col items-center">
              <motion.img
                src={OFFICIAL_LOGO_PATH}
                alt="شعار منصة Hallo Karte — تعلم الألماني بطريقة ممتعة"
                referrerPolicy="no-referrer"
                initial={{ scale: 0.96, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="w-full max-w-[290px] sm:max-w-[320px] aspect-square object-cover rounded-[22%] shadow-soft-lg bg-[#FFF9F0]"
              />

              {/* Interactive Sample German Word inside the hero stage */}
              <div className="w-full mt-5 pt-4 border-t border-[#0F172A]/8 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      dir="ltr"
                      lang="de"
                      className="font-de text-xl font-extrabold text-[#0F172A]"
                    >
                      <span className="text-[#0284C7]">der</span> Kaffee
                    </span>
                  </div>
                  <p className="text-sm text-[#64748B] mt-0.5">القهوة · كافيه</p>
                </div>
                <button
                  type="button"
                  onClick={() => speakGerman("der Kaffee")}
                  aria-label="استمع لنطق der Kaffee"
                  className="w-11 h-11 rounded-2xl bg-[#38BDF8]/18 text-[#0284C7] hover:bg-[#38BDF8]/30 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Subtle secondary floating German card on wide screens */}
            <motion.div
              animate={{ y: [0, -7, 0] }}
              transition={{ repeat: Infinity, duration: 4.4, ease: "easeInOut" }}
              className="hidden sm:flex items-center gap-3 absolute -top-3 left-2 lg:-left-2 rounded-2xl bg-[#FACC15] text-[#0F172A] px-4 py-2.5 shadow-soft"
            >
              <span dir="ltr" lang="de" className="font-de text-sm font-extrabold">
                Hallo!
              </span>
              <span className="text-xs font-bold">مرحباً</span>
            </motion.div>

            <motion.div
              animate={{ y: [0, 7, 0] }}
              transition={{ repeat: Infinity, duration: 4.8, ease: "easeInOut" }}
              className="hidden sm:flex items-center gap-2.5 absolute bottom-8 -right-1 lg:-right-3 rounded-2xl bg-white px-4 py-2.5 shadow-soft"
            >
              <span dir="ltr" lang="de" className="font-de text-sm font-extrabold text-[#0F766E]">
                das Buch
              </span>
              <span className="text-xs text-[#64748B]">الكتاب</span>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* How It Works — 3-Step Visual Flow */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl mb-10">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F172A]">
            كيف تعمل منصة{" "}
            <span dir="ltr" lang="de" className="font-de">
              Hallo Karte
            </span>
            ؟
          </h2>
          <p className="text-base text-[#475569] mt-3 leading-relaxed">
            ثلاث خطوات بسيطة تحوّل أي مذكرة ألمانية إلى جلسة دراسة ممتعة وفعّالة.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <motion.article
                key={step.number}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.35, delay: index * 0.08 }}
                className="relative rounded-3xl bg-white shadow-soft p-7 flex flex-col gap-5 hover:shadow-card-hover transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`w-13 h-13 rounded-2xl ${step.accentBg} ${step.accentText} flex items-center justify-center`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="font-de text-2xl font-extrabold text-[#CBD5E1] tabular-nums">
                    {step.number}
                  </span>
                </div>
                <div>
                  <h3 className="text-xl font-extrabold text-[#0F172A] mb-2">{step.title}</h3>
                  <p className="text-[15px] text-[#475569] leading-relaxed">{step.description}</p>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid md:grid-cols-3 gap-8 pt-8 border-t border-[#0F172A]/8">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="space-y-3">
                <div
                  className={`w-11 h-11 rounded-2xl ${item.tint} ${item.color} flex items-center justify-center`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-extrabold text-[#0F172A]">{item.title}</h3>
                <p className="text-sm text-[#475569] leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA Band */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-20">
        <div className="rounded-[2.25rem] bg-[#0F172A] text-white p-8 sm:p-12 shadow-soft-lg flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="max-w-xl text-center lg:text-right space-y-3">
            <h2 className="text-2xl sm:text-3xl font-extrabold">
              جاهز لأول عشر كلمات اليوم؟
            </h2>
            <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed">
              ابدأ مباشرة بالبطاقات الجاهزة أو جرّب اختباراً سريعاً لقياس مستواك في الألمانية.
            </p>
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-3">
              <button
                type="button"
                onClick={onEnterDashboard}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#FACC15] text-[#0F172A] text-sm font-extrabold hover:bg-[#FDE047] transition-colors cursor-pointer"
              >
                <span>افتح لوحة التحكم</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenQuiz}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-white/10 text-white hover:bg-white/20 text-sm font-bold transition-colors cursor-pointer"
              >
                <span>ابدأ اختباراً سريعاً</span>
              </button>
            </div>
          </div>

          <OwlMascot mood="studying" className="w-44 h-44 sm:w-52 sm:h-52 shrink-0" />
        </div>
      </section>
    </div>
  );
}
