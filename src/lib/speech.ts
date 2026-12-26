let activeUtterance: SpeechSynthesisUtterance | null = null;

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function speakGerman(
  text: string,
  options?: { rate?: number; onStart?: () => void; onEnd?: () => void }
): void {
  if (!isSpeechSupported() || !text.trim()) {
    options?.onEnd?.();
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "de-DE";
    utterance.rate = options?.rate ?? 0.92;
    utterance.pitch = 1.02;

    const voices = window.speechSynthesis.getVoices();
    const germanVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith("de-de")) ||
      voices.find((v) => v.lang.toLowerCase().startsWith("de"));
    if (germanVoice) {
      utterance.voice = germanVoice;
    }

    utterance.onstart = () => options?.onStart?.();
    utterance.onend = () => {
      activeUtterance = null;
      options?.onEnd?.();
    };
    utterance.onerror = () => {
      activeUtterance = null;
      options?.onEnd?.();
    };

    activeUtterance = utterance;
    window.speechSynthesis.speak(utterance);
  } catch {
    options?.onEnd?.();
  }
}

export function stopSpeech(): void {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
  activeUtterance = null;
}

export function getArticleStyle(article: string): {
  label: string;
  textClass: string;
  bgClass: string;
} | null {
  const normalized = article.trim().toLowerCase();
  if (normalized === "der") {
    return {
      label: "der · مذكر",
      textClass: "text-[#0284C7]",
      bgClass: "bg-[#38BDF8]/15",
    };
  }
  if (normalized === "die") {
    return {
      label: "die · مؤنث",
      textClass: "text-[#E11D48]",
      bgClass: "bg-[#FB7185]/15",
    };
  }
  if (normalized === "das") {
    return {
      label: "das · محايد",
      textClass: "text-[#0F766E]",
      bgClass: "bg-[#14B8A6]/15",
    };
  }
  return null;
}

export function formatGermanTerm(article: string, word: string): string {
  const cleanArticle = article.trim();
  const cleanWord = word.trim();
  return cleanArticle ? `${cleanArticle} ${cleanWord}` : cleanWord;
}
