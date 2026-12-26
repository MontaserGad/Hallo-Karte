import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export const MAX_PDF_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_AI_TEXT_CHARS = 12000;

export interface PdfExtractionResult {
  text: string;
  pageCount: number;
  truncated: boolean;
  originalLength: number;
}

export class PdfExtractionError extends Error {
  code: "INVALID_TYPE" | "TOO_LARGE" | "NO_TEXT" | "PARSE_ERROR";

  constructor(code: "INVALID_TYPE" | "TOO_LARGE" | "NO_TEXT" | "PARSE_ERROR", message: string) {
    super(message);
    this.code = code;
  }
}

export function chunkTextForAi(rawText: string, maxChars = MAX_AI_TEXT_CHARS): {
  trimmed: string;
  truncated: boolean;
  originalLength: number;
} {
  const cleaned = rawText
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (cleaned.length <= maxChars) {
    return { trimmed: cleaned, truncated: false, originalLength: cleaned.length };
  }

  // Prefer cutting cleanly at a sentence or whitespace boundary
  const slice = cleaned.slice(0, maxChars);
  const lastPeriod = slice.lastIndexOf(".");
  const lastSpace = slice.lastIndexOf(" ");
  const cutoff = lastPeriod > maxChars * 0.75 ? lastPeriod + 1 : lastSpace > 0 ? lastSpace : maxChars;

  return {
    trimmed: slice.slice(0, cutoff).trim(),
    truncated: true,
    originalLength: cleaned.length,
  };
}

export async function extractTextFromPdf(file: File): Promise<PdfExtractionResult> {
  const isPdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

  if (!isPdf) {
    throw new PdfExtractionError(
      "INVALID_TYPE",
      "صيغة الملف غير مدعومة. يرجى اختيار ملف بصيغة PDF فقط."
    );
  }

  if (file.size > MAX_PDF_SIZE_BYTES) {
    throw new PdfExtractionError(
      "TOO_LARGE",
      "حجم الملف يتجاوز الحد المسموح به (5 ميجابايت). يرجى اختيار ملف أصغر أو لصق النص مباشرة."
    );
  }

  let arrayBuffer: ArrayBuffer;
  try {
    arrayBuffer = await file.arrayBuffer();
  } catch {
    throw new PdfExtractionError(
      "PARSE_ERROR",
      "تعذر قراءة الملف من جهازك. يرجى المحاولة مرة أخرى أو لصق النص يدوياً."
    );
  }

  let pdfDocument: pdfjsLib.PDFDocumentProxy;
  try {
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
    pdfDocument = await loadingTask.promise;
  } catch {
    throw new PdfExtractionError(
      "PARSE_ERROR",
      "لم نتمكن من فتح ملف PDF (قد يكون تالفاً أو محمياً بكلمة مرور). يمكنك لصق النص الألماني يدوياً بسهولة."
    );
  }

  const pageCount = pdfDocument.numPages;
  const pageTexts: string[] = [];

  try {
    for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
      const page = await pdfDocument.getPage(pageNumber);
      const content = await page.getTextContent();
      const strings = content.items
        .map((item) => ("str" in item && typeof item.str === "string" ? item.str : ""))
        .filter(Boolean);
      if (strings.length > 0) {
        pageTexts.push(strings.join(" "));
      }
    }
  } catch {
    throw new PdfExtractionError(
      "PARSE_ERROR",
      "حدث خطأ أثناء استخراج النص من صفحات الملف. جرّب لصق النص الألماني يدوياً."
    );
  }

  const combined = pageTexts.join("\n\n").trim();
  // If extracted text has fewer than 10 readable letters/numbers, treat as scanned/image PDF
  const meaningfulChars = combined.replace(/[\s\p{P}\p{S}]/gu, "").length;
  if (meaningfulChars < 10) {
    throw new PdfExtractionError(
      "NO_TEXT",
      "يبدو أن ملف PDF هذا عبارة عن صور ممسوحة ضوئياً ولا يحتوي على نص قابل للاستخراج. يرجى التبديل إلى تبويب «لصق النص يدوياً» ولصق النص الألماني."
    );
  }

  const { trimmed, truncated, originalLength } = chunkTextForAi(combined);
  return {
    text: trimmed,
    pageCount,
    truncated,
    originalLength,
  };
}
