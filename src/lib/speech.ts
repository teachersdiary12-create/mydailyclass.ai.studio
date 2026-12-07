const SERIAL_PREFIX_RE =
  /^\s*(?:(?:প্রশ্ন|কাজ|আইটেম|বাক্য|অনুশীলনী|Question|Item)\s*[-–—]?\s*[০-৯0-9]+\s*(?:[:.)।\-–—]\s*|\s+)|Q\.?\s*[-–—]?\s*[০-৯0-9]+\s*[:.)।\-–—]\s*|\([০-৯0-9]+\)\s*|[০-৯0-9]+\s*(?:[.)।:]\s*|[-–—]\s+))/i;

/**
 * Strips leading question/item serial numbers (e.g., "১. ", "1) ", "(২) ", "প্রশ্ন ১: ", "Q1.")
 * from each line before TTS speaks, while keeping meaningful numbers inside sentences intact.
 */
export function stripSpeechSerialPrefix(raw: string): string {
  return raw
    .split(/\r?\n/)
    .map((line) => {
      let current = line.trim();
      for (let i = 0; i < 2; i++) {
        const next = current.replace(SERIAL_PREFIX_RE, "").trim();
        if (next === current) break;
        current = next;
      }
      return current;
    })
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export function speak(text: string, lang?: "bn-BD" | "en-US") {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const cleanText = stripSpeechSerialPrefix(text);
  if (!cleanText) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(cleanText);
  const resolvedLang = lang ?? (/[\u0980-\u09FF]/.test(cleanText) ? "bn-BD" : "en-US");
  u.lang = resolvedLang;
  u.rate = 0.88;
  const prefix = resolvedLang.slice(0, 2).toLowerCase();
  const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(prefix));
  if (voice) u.voice = voice;
  synth.speak(u);
}
