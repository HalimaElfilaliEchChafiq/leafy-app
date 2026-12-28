import type { Language } from "./catalog";
import { fold } from "./text";

const ARABIC = /[\u0600-\u06FF]/g;

/** Moroccan Arabic typed in Latin letters. It is answered in Arabic script. */
const DARIJA =
  /\b(wach|wash|bghit|3andi|3ndi|chno|chnou|chhal|ch7al|kayn|kayna|dyal|dyali|zit|zyout|sha3ri|cha3ri|hamla|7amla|weldi|benti|mzyan|3afak|salam|labas|fin|kifach|l7ml)\b/g;
const FRENCH =
  /\b(je|j|suis|est|et|les|des|une|un|pour|mon|ma|mes|huile|huiles|quelle|quel|quels|avez|vous|peau|cheveux|puis|peut|enceinte|bonjour|livraison|avec|sur|du|la|le|ai|quoi|comment|combien|merci|sont|ce|cette|contre|sans|pas|dans|que|qui)\b/g;
const ENGLISH =
  /\b(i|is|are|the|a|an|and|for|my|oil|oils|do|does|you|have|can|which|what|how|with|hair|skin|good|use|to|of|in|on|it|hello|hi|delivery|much|does|need|want|safe|please|thanks|it|best|recommend)\b/g;

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

export function detectLanguage(message: string, fallback: Language = "en"): Language {
  const letters = count(message, /\p{L}/gu);
  if (letters > 0 && count(message, ARABIC) / letters > 0.3) return "ar";
  const text = fold(message);
  const darija = count(text, DARIJA);
  const french = count(text, FRENCH) + (/[éèêçàùœ]/i.test(message) ? 1 : 0);
  const english = count(text, ENGLISH);
  if (darija >= 2 || (darija > 0 && darija >= french && darija >= english)) return "ar";
  if (french === english) return fallback;
  return french > english ? "fr" : "en";
}
