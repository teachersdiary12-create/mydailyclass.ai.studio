export function speak(text: string, lang?: "bn-BD" | "en-US") {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const resolvedLang = lang ?? (/[\u0980-\u09FF]/.test(text) ? "bn-BD" : "en-US");
  u.lang = resolvedLang;
  u.rate = 0.88;
  const prefix = resolvedLang.slice(0, 2).toLowerCase();
  const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(prefix));
  if (voice) u.voice = voice;
  synth.speak(u);
}
