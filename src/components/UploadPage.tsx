import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  FileUp,
  Info,
  Loader2,
  Pencil,
  Trash2,
  Volume2,
  Wand2,
  X,
} from "lucide-react";
import type { CefrLevel, Collection, Flashcard, GermanArticle } from "@/src/types";
import {
  PdfExtractionError,
  chunkTextForAi,
  extractTextFromPdf,
  type PdfExtractionResult,
} from "@/src/lib/pdfExtractor";
import { formatGermanTerm, speakGerman } from "@/src/lib/speech";
import { collectionsRepository } from "@/src/lib/collectionsRepository";
import { OwlMascot } from "./OwlMascot";

interface UploadPageProps {
  onSaveCollection: (collection: Collection) => void;
  onCancel: () => void;
}

interface DraftCard {
  id: string;
  german: string;
  article: GermanArticle;
  arabic: string;
  exampleDe: string;
  exampleAr: string;
  level: CefrLevel;
  grammarNote: string;
}

const LOADING_MESSAGES = [
  "جاري قراءة النص الألماني بعناية...",
  "البومة تختار لك أهم الكلمات والمفردات العملية...",
  "نكتب لك أمثلة طبيعية وملاحظات نحوية مبسطة...",
  "لحظات قليلة وتكون بطاقاتك جاهزة للمراجعة والحفظ!",
];

const CEFR_OPTIONS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

const ACCENT_OPTIONS: Array<{ value: Collection["accent"]; label: string; swatch: string }> = [
  { value: "teal", label: "تركوازي", swatch: "bg-[#14B8A6]" },
  { value: "sky", label: "أزرق سماوي", swatch: "bg-[#38BDF8]" },
  { value: "yellow", label: "أصفر مشمس", swatch: "bg-[#FACC15]" },
  { value: "coral", label: "مرجاني", swatch: "bg-[#FB7185]" },
];

export function UploadPage({ onSaveCollection, onCancel }: UploadPageProps) {
  const [inputMode, setInputMode] = useState<"pdf" | "text">("pdf");
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState("");
  const [extractingPdf, setExtractingPdf] = useState(false);
  const [extraction, setExtraction] = useState<PdfExtractionResult | null>(null);
  const [showExtractedPreview, setShowExtractedPreview] = useState(false);
  const [pastedText, setPastedText] = useState("");

  const [deckTitle, setDeckTitle] = useState("");
  const [deckDesc, setDeckDesc] = useState("");
  const [deckLevel, setDeckLevel] = useState<CefrLevel>("A1");
  const [deckAccent, setDeckAccent] = useState<Collection["accent"]>("teal");
  const [cardCount, setCardCount] = useState(8);

  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [generating, setGenerating] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [error, setError] = useState("");
  const [errorCode, setErrorCode] = useState<string | null>(null);

  const [draftCards, setDraftCards] = useState<DraftCard[] | null>(null);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/config-status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.aiConfigured === "boolean") {
          setAiConfigured(data.aiConfigured);
        }
      })
      .catch(() => {
        // Leave null silently on transient network error
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!generating) return;
    setLoadingMsgIdx(0);
    const timer = window.setInterval(() => {
      setLoadingMsgIdx((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [generating]);

  const handlePdfFile = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setErrorCode(null);
    setExtraction(null);
    setFileName(file.name);
    setExtractingPdf(true);

    try {
      const result = await extractTextFromPdf(file);
      setExtraction(result);
      if (!deckTitle.trim()) {
        setDeckTitle(file.name.replace(/\.pdf$/i, "").trim());
      }
    } catch (err) {
      setFileName("");
      if (err instanceof PdfExtractionError) {
        setError(err.message);
        setErrorCode(err.code);
      } else {
        setError("تعذر قراءة ملف PDF. يمكنك لصق النص الألماني يدوياً.");
        setErrorCode("PARSE_ERROR");
      }
    } finally {
      setExtractingPdf(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const activeSourceText =
    inputMode === "pdf" ? extraction?.text ?? "" : chunkTextForAi(pastedText).trimmed;

  const handleGenerate = async () => {
    setError("");
    setErrorCode(null);

    if (inputMode === "pdf" && !extraction?.text) {
      setError("يرجى رفع ملف PDF يحتوي على نص ألماني أولاً، أو التبديل إلى تبويب لصق النص يدوياً.");
      return;
    }

    if (inputMode === "text" && activeSourceText.length < 5) {
      setError("يرجى لصق نص ألماني لا يقل عن 5 أحرف قبل بدء التوليد.");
      return;
    }

    setGenerating(true);
    try {
      const response = await fetch("/api/generate-cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: activeSourceText,
          deckName: deckTitle.trim() || undefined,
          cardCount,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (data.code === "MISSING_API_KEY") {
          setAiConfigured(false);
        }
        setErrorCode(data.code || "ERROR");
        throw new Error(data.error || "تعذر توليد البطاقات حالياً. يرجى المحاولة مرة أخرى.");
      }

      const rawCards: Array<Record<string, unknown>> = Array.isArray(data.cards) ? data.cards : [];
      if (rawCards.length === 0) {
        throw new Error("لم يتم استخراج بطاقات من هذا النص. جرّب نصاً أوضح.");
      }

      const now = Date.now();
      const normalized: DraftCard[] = rawCards.map((c, idx) => ({
        id: `draft-${now}-${idx}`,
        german: String(c.german ?? "").trim(),
        article:
          c.article === "der" || c.article === "die" || c.article === "das" ? c.article : "",
        arabic: String(c.arabic ?? "").trim(),
        exampleDe: String(c.exampleDe ?? "").trim(),
        exampleAr: String(c.exampleAr ?? "").trim(),
        level: CEFR_OPTIONS.includes(c.level as CefrLevel) ? (c.level as CefrLevel) : "A1",
        grammarNote: String(c.grammarNote ?? "").trim(),
      }));

      setDraftCards(normalized);
      if (CEFR_OPTIONS.includes(data.deckLevel as CefrLevel)) {
        setDeckLevel(data.deckLevel as CefrLevel);
      }
      if (!deckTitle.trim()) {
        setDeckTitle(fileName ? fileName.replace(/\.pdf$/i, "") : "مجموعة جديدة من الذكاء الاصطناعي");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع أثناء الاتصال بالخادم.");
    } finally {
      setGenerating(false);
    }
  };

  const handleUpdateDraft = (id: string, patch: Partial<DraftCard>) => {
    setDraftCards((prev) =>
      prev ? prev.map((card) => (card.id === id ? { ...card, ...patch } : card)) : null
    );
  };

  const handleDeleteDraft = (id: string) => {
    setDraftCards((prev) => (prev ? prev.filter((card) => card.id !== id) : null));
    if (editingCardId === id) {
      setEditingCardId(null);
    }
  };

  const handleSaveCollection = () => {
    if (!draftCards || draftCards.length === 0) return;
    const cards: Flashcard[] = draftCards.map((c) => ({
      id: collectionsRepository.createId(),
      german: c.german || "Wort",
      article: c.article,
      arabic: c.arabic || "معنى",
      pronunciation: "—",
      exampleDe: c.exampleDe || formatGermanTerm(c.article, c.german),
      exampleAr: c.exampleAr || c.arabic,
      category: "مستورد بالذكاء الاصطناعي",
      level: c.level,
      grammarNote: c.grammarNote,
      favorite: false,
      learned: false,
      reviewCount: 0,
    }));

    const newCol: Collection = {
      id: collectionsRepository.createId(),
      title: deckTitle.trim() || "مجموعة مستوردة",
      description:
        deckDesc.trim() || `مجموعة مكوّنة من ${cards.length} بطاقة تم استخراجها وتحريرها من ملفك.`,
      level: deckLevel,
      accent: deckAccent,
      source: "pdf",
      createdAt: new Date().toISOString().slice(0, 10),
      cards,
    };

    onSaveCollection(newCol);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
            توليد بطاقات ذكية من PDF
          </h1>
          <p className="text-sm text-[#64748B]">
            ارفع ملف الدرس بصيغة PDF (حتى 5 ميجابايت) أو الصق النص الألماني، لاستخراج بطاقات جاهزة
            بالمعنى والنحو والأمثلة.
          </p>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#475569] hover:text-[#0F172A] cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <span>العودة للوحة التحكم</span>
          <ArrowLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Missing API Key Calm Arabic Notice (never crashes) */}
      {aiConfigured === false && (
        <div
          role="status"
          className="rounded-3xl bg-[#FEF9C3] border border-[#FACC15] p-5 flex items-start gap-3 text-[#854D0E]"
        >
          <Info className="w-5 h-5 shrink-0 mt-0.5 text-[#A16207]" />
          <div className="space-y-1 text-sm">
            <p className="font-extrabold">ملاحظة بخصوص مفتاح الذكاء الاصطناعي</p>
            <p className="leading-relaxed">
              تحتاج ميزة التوليد التلقائي إلى ضبط متغير البيئة{" "}
              <span dir="ltr" className="font-de font-extrabold">
                GEMINI_API_KEY
              </span>{" "}
              على الخادم (من لوحة الأسرار Secrets). لا يزال بإمكانك استخراج نص ملفات PDF وقراءته أو
              إضافة البطاقات يدوياً داخل «مجموعاتي» بدون أي مشكلة.
            </p>
          </div>
        </div>
      )}

      {/* Main Content Stages */}
      <AnimatePresence mode="wait">
        {generating ? (
          <motion.section
            key="loading-stage"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="rounded-[2.25rem] bg-white shadow-soft-lg p-10 sm:p-14 text-center space-y-5"
          >
            <OwlMascot mood="studying" className="w-44 h-44 mx-auto" />
            <div className="inline-flex items-center gap-2 text-[#0F766E] font-extrabold text-base">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>جاري إنشاء البطاقات بالذكاء الاصطناعي...</span>
            </div>
            <AnimatePresence mode="wait">
              <motion.p
                key={loadingMsgIdx}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                className="text-sm sm:text-base text-[#475569] min-h-[28px]"
              >
                {LOADING_MESSAGES[loadingMsgIdx]}
              </motion.p>
            </AnimatePresence>
          </motion.section>
        ) : draftCards ? (
          <motion.section
            key="preview-stage"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {/* Collection Metadata Bar */}
            <div className="rounded-3xl bg-white shadow-soft p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#065F46] font-extrabold text-base">
                <CheckCircle2 className="w-5 h-5 text-[#10B981]" />
                <span className="tabular-nums">
                  تم توليد {draftCards.length} بطاقات! راجعها وعدّل أو احذف ما تريد قبل الحفظ.
                </span>
              </div>

              <div className="grid sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-6">
                  <label className="block text-xs font-bold text-[#475569] mb-1">اسم المجموعة الجديدة</label>
                  <input
                    type="text"
                    value={deckTitle}
                    onChange={(e) => setDeckTitle(e.target.value)}
                    placeholder="مثال: كلمات الفصل الأول"
                    className="w-full h-11 px-4 rounded-2xl bg-[#FFF9F0] border border-[#0F172A]/10 text-sm font-bold focus:outline-none focus:border-[#14B8A6]"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-[#475569] mb-1">مستوى المجموعة</label>
                  <select
                    value={deckLevel}
                    onChange={(e) => setDeckLevel(e.target.value as CefrLevel)}
                    dir="ltr"
                    className="w-full h-11 px-3 rounded-2xl bg-[#FFF9F0] border border-[#0F172A]/10 text-sm font-de font-bold"
                  >
                    {CEFR_OPTIONS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-[#475569] mb-1">لون المجموعة</label>
                  <div className="flex items-center gap-2 h-11">
                    {ACCENT_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDeckAccent(opt.value)}
                        aria-label={opt.label}
                        className={`w-8 h-8 rounded-full ${opt.swatch} cursor-pointer transition-transform ${
                          deckAccent === opt.value
                            ? "ring-2 ring-offset-2 ring-[#0F172A] scale-110"
                            : "opacity-75 hover:opacity-100"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="sm:col-span-12">
                  <label className="block text-xs font-bold text-[#475569] mb-1">وصف مختصر (اختياري)</label>
                  <input
                    type="text"
                    value={deckDesc}
                    onChange={(e) => setDeckDesc(e.target.value)}
                    placeholder="وصف بسيط يذكّرك بموضوع هذا الملف"
                    className="w-full h-10 px-4 rounded-2xl bg-[#FFF9F0] border border-[#0F172A]/10 text-sm focus:outline-none focus:border-[#14B8A6]"
                  />
                </div>
              </div>
            </div>

            {/* Editable Generated Cards List */}
            {draftCards.length === 0 ? (
              <div className="rounded-3xl bg-white shadow-soft p-10 text-center space-y-3">
                <p className="font-bold text-[#0F172A]">تم حذف جميع البطاقات من المعاينة</p>
                <button
                  type="button"
                  onClick={() => setDraftCards(null)}
                  className="px-5 py-2.5 rounded-2xl bg-[#0F172A] text-white text-sm font-bold cursor-pointer"
                >
                  العودة لتوليد بطاقات جديدة
                </button>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {draftCards.map((card) => {
                  const isEditing = editingCardId === card.id;
                  return (
                    <article
                      key={card.id}
                      className="rounded-3xl bg-white shadow-soft p-5 space-y-3"
                    >
                      {isEditing ? (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold text-[#0F766E]">تعديل البطاقة</span>
                            <button
                              type="button"
                              onClick={() => setEditingCardId(null)}
                              aria-label="إنهاء التعديل"
                              className="w-8 h-8 rounded-xl bg-[#FFF9F0] flex items-center justify-center text-[#475569] cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <select
                              value={card.article}
                              dir="ltr"
                              onChange={(e) =>
                                handleUpdateDraft(card.id, {
                                  article: e.target.value as GermanArticle,
                                })
                              }
                              className="h-10 px-2 rounded-xl bg-[#FFF9F0] border border-[#0F172A]/10 text-xs font-de font-bold"
                            >
                              <option value="">بدون</option>
                              <option value="der">der</option>
                              <option value="die">die</option>
                              <option value="das">das</option>
                            </select>
                            <input
                              type="text"
                              dir="ltr"
                              value={card.german}
                              onChange={(e) => handleUpdateDraft(card.id, { german: e.target.value })}
                              className="col-span-2 h-10 px-3 rounded-xl bg-[#FFF9F0] border border-[#0F172A]/10 text-sm font-de font-bold"
                            />
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              type="text"
                              value={card.arabic}
                              onChange={(e) => handleUpdateDraft(card.id, { arabic: e.target.value })}
                              className="col-span-2 h-10 px-3 rounded-xl bg-[#FFF9F0] border border-[#0F172A]/10 text-sm font-semibold"
                            />
                            <select
                              value={card.level}
                              dir="ltr"
                              onChange={(e) =>
                                handleUpdateDraft(card.id, { level: e.target.value as CefrLevel })
                              }
                              className="h-10 px-2 rounded-xl bg-[#FFF9F0] border border-[#0F172A]/10 text-xs font-de font-bold"
                            >
                              {CEFR_OPTIONS.map((lvl) => (
                                <option key={lvl} value={lvl}>
                                  {lvl}
                                </option>
                              ))}
                            </select>
                          </div>
                          <input
                            type="text"
                            value={card.grammarNote}
                            placeholder="ملاحظة نحوية"
                            onChange={(e) =>
                              handleUpdateDraft(card.id, { grammarNote: e.target.value })
                            }
                            className="w-full h-10 px-3 rounded-xl bg-[#FFF9F0] border border-[#0F172A]/10 text-xs"
                          />
                          <input
                            type="text"
                            dir="ltr"
                            value={card.exampleDe}
                            placeholder="مثال بالألمانية"
                            onChange={(e) =>
                              handleUpdateDraft(card.id, { exampleDe: e.target.value })
                            }
                            className="w-full h-10 px-3 rounded-xl bg-[#FFF9F0] border border-[#0F172A]/10 text-xs font-de"
                          />
                          <input
                            type="text"
                            value={card.exampleAr}
                            placeholder="ترجمة المثال"
                            onChange={(e) =>
                              handleUpdateDraft(card.id, { exampleAr: e.target.value })
                            }
                            className="w-full h-10 px-3 rounded-xl bg-[#FFF9F0] border border-[#0F172A]/10 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => setEditingCardId(null)}
                            className="w-full py-2 rounded-xl bg-[#14B8A6] text-white text-xs font-bold cursor-pointer"
                          >
                            اعتماد التعديل
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span
                                dir="ltr"
                                className="font-de text-xs font-extrabold text-[#0284C7]"
                              >
                                {card.level}
                              </span>
                              <p
                                dir="ltr"
                                lang="de"
                                className="font-de text-xl font-extrabold text-[#0F172A] text-left"
                              >
                                {formatGermanTerm(card.article, card.german)}
                              </p>
                              <p className="text-base font-bold text-[#0F766E] mt-0.5">
                                {card.arabic}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  speakGerman(formatGermanTerm(card.article, card.german))
                                }
                                aria-label="استمع للنطق"
                                className="w-8 h-8 rounded-xl bg-[#38BDF8]/15 text-[#0284C7] flex items-center justify-center cursor-pointer"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingCardId(card.id)}
                                aria-label="تعديل البطاقة"
                                className="w-8 h-8 rounded-xl bg-[#FFF9F0] text-[#0F766E] flex items-center justify-center cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteDraft(card.id)}
                                aria-label="حذف البطاقة"
                                className="w-8 h-8 rounded-xl bg-[#FFF9F0] text-[#94A3B8] hover:text-[#E11D48] flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          {card.grammarNote && (
                            <p className="text-xs text-[#475569] bg-[#FFF9F0] rounded-xl px-3 py-2 leading-relaxed">
                              <span className="font-bold text-[#0F172A]">قاعدة: </span>
                              {card.grammarNote}
                            </p>
                          )}
                          <div className="pt-2 border-t border-[#0F172A]/6 space-y-0.5">
                            <p dir="ltr" lang="de" className="font-de text-xs text-[#334155] text-left">
                              {card.exampleDe}
                            </p>
                            <p className="text-xs text-[#64748B]">{card.exampleAr}</p>
                          </div>
                        </>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            {/* Save Actions */}
            {draftCards.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDraftCards(null)}
                  className="px-6 py-3 rounded-2xl bg-white shadow-soft text-sm font-bold text-[#475569] hover:text-[#0F172A] cursor-pointer"
                >
                  تعديل النص أو رفع ملف آخر
                </button>
                <button
                  type="button"
                  onClick={handleSaveCollection}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-[#14B8A6] text-white hover:bg-[#0F766E] text-sm font-extrabold shadow-soft cursor-pointer transition-colors"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  <span>حفظ الكل كمجموعة جديدة ({draftCards.length} بطاقات)</span>
                </button>
              </div>
            )}
          </motion.section>
        ) : (
          <motion.section
            key="upload-stage"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-[2.25rem] bg-white shadow-soft-lg p-6 sm:p-8 space-y-6"
          >
            {/* Mode Tabs */}
            <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-[#F7EFE2]">
              <button
                type="button"
                onClick={() => {
                  setInputMode("pdf");
                  setError("");
                  setErrorCode(null);
                }}
                className={`py-2.5 rounded-xl text-sm font-bold cursor-pointer transition-colors ${
                  inputMode === "pdf" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B]"
                }`}
              >
                رفع ملف PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  setInputMode("text");
                  setError("");
                  setErrorCode(null);
                }}
                className={`py-2.5 rounded-xl text-sm font-bold cursor-pointer transition-colors ${
                  inputMode === "text" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B]"
                }`}
              >
                لصق النص يدوياً
              </button>
            </div>

            {inputMode === "pdf" ? (
              <div className="space-y-4">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    void handlePdfFile(e.dataTransfer.files?.[0]);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`rounded-3xl border-2 border-dashed p-10 text-center cursor-pointer transition-all space-y-3 ${
                    dragging
                      ? "border-[#14B8A6] bg-[#14B8A6]/10 scale-[1.01]"
                      : "border-[#38BDF8] bg-[#38BDF8]/6 hover:bg-[#38BDF8]/12"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    onChange={(e) => void handlePdfFile(e.target.files?.[0])}
                  />

                  <div className="w-16 h-16 rounded-2xl bg-white shadow-soft mx-auto flex items-center justify-center text-[#0284C7]">
                    {extractingPdf ? (
                      <Loader2 className="w-8 h-8 animate-spin text-[#14B8A6]" />
                    ) : extraction ? (
                      <FileText className="w-8 h-8 text-[#14B8A6]" />
                    ) : (
                      <FileUp className="w-8 h-8" />
                    )}
                  </div>

                  {extractingPdf ? (
                    <p className="text-base font-bold text-[#0F766E]">
                      جاري استخراج النص الحقيقي من ملف PDF...
                    </p>
                  ) : extraction ? (
                    <div className="space-y-1">
                      <p dir="ltr" className="font-de text-base font-extrabold text-[#0F172A]">
                        {fileName}
                      </p>
                      <p className="text-sm font-semibold text-[#0F766E] tabular-nums">
                        تم استخراج {extraction.text.length.toLocaleString("en-US")} حرف من{" "}
                        {extraction.pageCount} صفحات بنجاح
                      </p>
                      {extraction.truncated && (
                        <p className="text-xs text-[#A16207]">
                          تم تقسيم النص تلقائياً لأول 12,000 حرف ليتناسب مع حدود الذكاء الاصطناعي.
                        </p>
                      )}
                      <p className="text-xs text-[#64748B] pt-1">اضغط هنا لاختيار ملف آخر</p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-lg font-extrabold text-[#0F172A]">
                        اسحب وأفلت ملف PDF هنا أو اضغط للاختيار
                      </p>
                      <p className="text-sm text-[#64748B]">
                        الحد الأقصى لحجم الملف 5 ميجابايت · يستخرج النص الحقيقي من الصفحات
                      </p>
                    </div>
                  )}
                </div>

                {/* Real Extracted Text Toggle Preview */}
                {extraction && (
                  <div className="rounded-2xl bg-[#FFF9F0] p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[#334155]">
                        معاينة النص المستخرج من PDF
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowExtractedPreview((prev) => !prev)}
                        className="text-xs font-bold text-[#0284C7] hover:underline cursor-pointer"
                      >
                        {showExtractedPreview ? "إخفاء" : "عرض النص"}
                      </button>
                    </div>
                    {showExtractedPreview && (
                      <pre
                        dir="ltr"
                        className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words text-xs font-de text-[#334155] leading-relaxed bg-white rounded-xl p-3 border border-[#0F172A]/8"
                      >
                        {extraction.text}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <label
                  htmlFor="manual-german-text"
                  className="block text-sm font-bold text-[#334155]"
                >
                  الصق النص أو قائمة الكلمات الألمانية هنا
                </label>
                <textarea
                  id="manual-german-text"
                  dir="ltr"
                  rows={7}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Guten Tag! Ich fahre jeden Tag mit dem Zug zum Bahnhof. In der Pause kaufe ich ein frisches Brot und trinke Kaffee..."
                  className="w-full p-4 rounded-2xl bg-[#FFF9F0] border border-[#0F172A]/12 text-sm font-de text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
                />
                <p className="text-xs text-[#64748B] tabular-nums">
                  {pastedText.length.toLocaleString("en-US")} حرف
                  {pastedText.length > 12000
                    ? " · سيتم أخذ أول 12,000 حرف بأمان لتوليد البطاقات"
                    : ""}
                </p>
              </div>
            )}

            {/* Options Row */}
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-sm font-bold text-[#334155] mb-1.5">
                  اسم المجموعة (اختياري)
                </label>
                <input
                  type="text"
                  value={deckTitle}
                  onChange={(e) => setDeckTitle(e.target.value)}
                  placeholder="مثال: كلمات السفر — الدرس الثالث"
                  className="w-full h-11 px-4 rounded-2xl bg-[#FFF9F0] border border-[#0F172A]/10 text-sm focus:outline-none focus:border-[#14B8A6]"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#334155] mb-1.5">عدد البطاقات</label>
                <select
                  value={cardCount}
                  onChange={(e) => setCardCount(Number(e.target.value))}
                  className="w-full h-11 px-3 rounded-2xl bg-[#FFF9F0] border border-[#0F172A]/10 text-sm font-bold tabular-nums"
                >
                  <option value={5}>5 بطاقات</option>
                  <option value={8}>8 بطاقات</option>
                  <option value={10}>10 بطاقات</option>
                  <option value={15}>15 بطاقة</option>
                </select>
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <div
                role="alert"
                className="rounded-2xl bg-[#FEF2F2] text-[#B91C1C] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm font-semibold"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
                {(errorCode === "NO_TEXT" || errorCode === "PARSE_ERROR" || errorCode === "TOO_LARGE") &&
                  inputMode === "pdf" && (
                    <button
                      type="button"
                      onClick={() => {
                        setInputMode("text");
                        setError("");
                        setErrorCode(null);
                      }}
                      className="px-4 py-2 rounded-xl bg-white text-[#0F172A] text-xs font-extrabold cursor-pointer shrink-0 shadow-sm"
                    >
                      لصق النص يدوياً
                    </button>
                  )}
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleGenerate()}
              disabled={extractingPdf}
              className="w-full h-13 rounded-2xl bg-[#0F172A] text-white text-base font-extrabold hover:bg-[#1E293B] disabled:opacity-60 flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
            >
              <Wand2 className="w-5 h-5 text-[#FACC15]" />
              <span>توليد البطاقات الذكية الآن</span>
            </button>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
