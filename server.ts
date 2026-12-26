import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { GoogleGenAI } from "@google/genai";

const app = express();
app.use(express.json({ limit: "6mb" }));

const PORT = Number(process.env.PORT) || 3000;
const MAX_TEXT_CHARS = 12000;

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function cleanJsonFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function extractJsonArrayText(raw: string): string {
  const cleaned = cleanJsonFences(raw);
  if (cleaned.startsWith("[") && cleaned.endsWith("]")) {
    return cleaned;
  }
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start !== -1 && end !== -1 && end > start) {
    return cleaned.slice(start, end + 1);
  }
  return cleaned;
}

const CARD_ARRAY_SCHEMA = {
  type: "array",
  items: {
    type: "object",
    properties: {
      german: {
        type: "string",
        description: "The German word or phrase, including article 'der', 'die', or 'das' for nouns (e.g. 'der Bahnhof').",
      },
      arabic: {
        type: "string",
        description: "Accurate, natural Arabic meaning.",
      },
      exampleDe: {
        type: "string",
        description: "One short, natural German example sentence using this word.",
      },
      exampleAr: {
        type: "string",
        description: "Natural Arabic translation of the example sentence.",
      },
      level: {
        type: "string",
        description: "Estimated CEFR level: A1, A2, B1, B2, C1, or C2.",
      },
      grammarNote: {
        type: "string",
        description: "One concise, helpful Arabic grammar tip (plural form, gender rule, or case).",
      },
    },
    required: ["german", "arabic", "exampleDe", "exampleAr", "level", "grammarNote"],
  },
};

function normalizeLevel(value: unknown): "A1" | "A2" | "B1" | "B2" | "C1" | "C2" {
  const upper = String(value ?? "").toUpperCase();
  if (upper.includes("C2")) return "C2";
  if (upper.includes("C1")) return "C1";
  if (upper.includes("B2")) return "B2";
  if (upper.includes("B1")) return "B1";
  if (upper.includes("A2")) return "A2";
  return "A1";
}

function splitGermanArticle(rawGerman: string): { article: "der" | "die" | "das" | ""; word: string } {
  const trimmed = rawGerman.trim();
  const match = trimmed.match(/^(der|die|das)\s+(.+)$/i);
  if (match) {
    return {
      article: match[1].toLowerCase() as "der" | "die" | "das",
      word: match[2].trim(),
    };
  }
  return { article: "", word: trimmed };
}

function safeChunkText(text: string): string {
  const normalized = text.replace(/\r\n/g, "\n").replace(/\s+/g, " ").trim();
  if (normalized.length <= MAX_TEXT_CHARS) return normalized;
  const slice = normalized.slice(0, MAX_TEXT_CHARS);
  const lastPeriod = slice.lastIndexOf(".");
  return lastPeriod > MAX_TEXT_CHARS * 0.7 ? slice.slice(0, lastPeriod + 1).trim() : slice.trim();
}

app.get("/api/config-status", (_req, res) => {
  res.json({
    aiConfigured: Boolean(getAiClient()),
    supabaseConfigured: Boolean(
      (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL) &&
        (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY)
    ),
  });
});

app.post("/api/generate-cards", async (req, res) => {
  try {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        code: "MISSING_API_KEY",
        error:
          "ميزة توليد البطاقات بالذكاء الاصطناعي تحتاج إلى تفعيل GEMINI_API_KEY في متغيرات البيئة (Secrets) على الخادم.",
      });
      return;
    }

    const body = req.body ?? {};
    const rawText = typeof body.text === "string" ? body.text : "";
    const textInput = safeChunkText(rawText);
    const deckNameHint = typeof body.deckName === "string" ? body.deckName.trim() : "";
    const rawCount = Number(body.cardCount);
    const cardCount = Number.isFinite(rawCount) ? Math.min(Math.max(Math.round(rawCount), 3), 20) : 8;

    if (!textInput || textInput.length < 5) {
      res.status(400).json({
        code: "EMPTY_TEXT",
        error: "يرجى رفع ملف PDF يحتوي على نص قابل للاستخراج أو لصق نص ألماني لا يقل عن 5 أحرف.",
      });
      return;
    }

    const systemInstruction = `You are a friendly German-Arabic language teacher creating flashcards for Hallo Karte.
Return ONLY a strictly valid JSON array of ${cardCount} German-Arabic flashcards extracted from the provided text. Do NOT wrap the JSON in markdown fences or add commentary.
Each item MUST have:
- "german": the German word or phrase (ALWAYS include the article "der", "die", or "das" for nouns, e.g., "der Bahnhof")
- "arabic": clear, natural Arabic meaning
- "exampleDe": one short natural German example sentence
- "exampleAr": natural Arabic translation of the example sentence
- "level": estimated CEFR level ("A1", "A2", "B1", "B2", "C1", or "C2")
- "grammarNote": one short, useful Arabic grammar explanation (e.g. plural form, gender rule, or verb conjugation/case)`;

    const userPrompt = deckNameHint
      ? `Topic hint: "${deckNameHint}".\nExtract ${cardCount} useful German flashcards as a valid JSON array from this text:\n\n${textInput}`
      : `Extract ${cardCount} useful German flashcards as a valid JSON array from this text:\n\n${textInput}`;

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      input: userPrompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: "low" },
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: CARD_ARRAY_SCHEMA,
      },
    });

    const rawOutput = interaction.output_text ?? "";
    if (!rawOutput.trim()) {
      res.status(502).json({
        code: "EMPTY_AI_RESPONSE",
        error: "لم يرجع الذكاء الاصطناعي أي بطاقات. جرّب نصاً أوضح أو أطول قليلاً.",
      });
      return;
    }

    let parsed: unknown;
    try {
      const jsonString = extractJsonArrayText(rawOutput);
      parsed = JSON.parse(jsonString);
    } catch (parseErr) {
      console.error("JSON parse error on AI output:", parseErr);
      res.status(502).json({
        code: "PARSE_ERROR",
        error: "تعذر قراءة صيغة البطاقات العائدة من الذكاء الاصطناعي. حاول مرة أخرى.",
      });
      return;
    }

    const rawCards = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === "object" && Array.isArray((parsed as { cards?: unknown[] }).cards)
        ? (parsed as { cards: unknown[] }).cards
        : [];

    if (rawCards.length === 0) {
      res.status(502).json({
        code: "NO_CARDS",
        error: "لم يتم العثور على كلمات ألمانية مناسبة في هذا النص.",
      });
      return;
    }

    const normalizedCards = rawCards
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const record = item as Record<string, unknown>;
        const germanRaw = String(record.german ?? "").trim();
        const arabic = String(record.arabic ?? "").trim();
        if (!germanRaw || !arabic) return null;

        const { article, word } = splitGermanArticle(germanRaw);
        return {
          german: word,
          article,
          arabic,
          exampleDe: String(record.exampleDe ?? "").trim() || germanRaw,
          exampleAr: String(record.exampleAr ?? "").trim() || arabic,
          level: normalizeLevel(record.level),
          grammarNote: String(record.grammarNote ?? "").trim(),
        };
      })
      .filter((c): c is NonNullable<typeof c> => c !== null);

    if (normalizedCards.length === 0) {
      res.status(502).json({
        code: "INVALID_CARDS",
        error: "لم تتضمن الاستجابة بطاقات صالحة. يرجى المحاولة مرة أخرى.",
      });
      return;
    }

    res.json({
      cards: normalizedCards,
      deckLevel: normalizedCards[0].level,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Failed to generate flashcards:", message);
    if (message.includes("429") || message.includes("RESOURCE_EXHAUSTED")) {
      res.status(429).json({
        code: "RATE_LIMIT",
        error: "تم تجاوز حد الاستخدام المؤقت. انتظر لحظات ثم أعد المحاولة.",
      });
      return;
    }
    res.status(500).json({
      code: "SERVER_ERROR",
      error: "حدث خطأ أثناء توليد البطاقات بالذكاء الاصطناعي. حاول مرة أخرى.",
    });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

async function startServer() {
  const isProduction = process.env.NODE_ENV === "production";

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexPath = path.join(distDir, "index.html");
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send("Application build not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Hallo Karte server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
