import type { Language } from "@/core/catalog";
import { needsProfessional } from "@/core/safety";
import type { Situation } from "@/core/situations";

type Phrases = {
  no: (names: string) => string;
  careful: (names: string) => string;
  guideSays: string;
  avoidList: (situation: string, names: string) => string;
  noInformation: (situation: string) => string;
  others: string;
  /** The second form names a midwife, for pregnancy and breastfeeding. */
  professional: string;
  professionalBirth: string;
  notInCatalogue: (names: string) => string;
  alsoMissing: (names: string) => string;
  offTopic: string;
  generalAdvice: string;
  unknown: string;
  fromGuide: string;
  notMedicine: string;
  oil: (name: string) => string;
  and: string;
  situations: Record<Situation, string>;
};

/** Fixed sentences for every answer where safety matters, in the three languages. */
export const PHRASES: Record<Language, Phrases> = {
  en: {
    no: (names) => `No, please do not use ${names} in your situation.`,
    careful: (names) => `Please be careful with ${names}.`,
    guideSays: "Our guide says:",
    avoidList: (situation, names) => `For ${situation}, our guide advises against ${names}.`,
    noInformation: (situation) =>
      `Our guide has no information about the other oils for ${situation}, so we cannot say that they are suitable.`,
    others: "These oils are not in that list. Read the note on each one before you choose.",
    professional: "Please ask a doctor or pharmacist before you use any oil.",
    professionalBirth: "Please ask a doctor, midwife or pharmacist before you use any oil.",
    notInCatalogue: (names) =>
      `We do not sell ${names} oil: it is not in our catalogue. Tell me what you need it for, and I will look for one of our own oils.`,
    alsoMissing: (names) => `We do not sell ${names} oil.`,
    generalAdvice: "General advice",
    offTopic:
      "I can only help with LEAFY: our oils, how to use them, blends, orders and delivery. What would you like to know?",
    unknown:
      "I don't know: our guide has no answer to that. Please contact us on WhatsApp or Instagram.",
    fromGuide: "Here is what our guide says.",
    notMedicine: "Our oils are cosmetics. They do not treat a condition or replace medical advice.",
    oil: (name) => `${name.toLowerCase()} oil`,
    and: "and",
    situations: {
      pregnancy: "pregnancy",
      breastfeeding: "breastfeeding",
      children: "children",
      "nut-allergy": "a nut allergy",
      "sesame-allergy": "a sesame allergy",
      "daisy-allergy": "an allergy to the daisy family",
      "marine-allergy": "an allergy to marine products",
      "other-allergy": "allergies",
      "sensitive-skin": "sensitive skin",
      eyes: "use near the eyes",
      "clogged-pores": "skin that clogs easily",
      undiluted: "undiluted use",
      ingestion: "swallowing",
      "hair-growth": "hair growth",
      medical: "a medical condition",
    },
  },
  fr: {
    no: (names) => `Non, n’utilisez pas ${names} dans votre situation.`,
    careful: (names) => `Soyez prudent avec ${names}.`,
    guideSays: "Notre guide indique :",
    avoidList: (situation, names) => `Pour ${situation}, notre guide déconseille ${names}.`,
    noInformation: (situation) =>
      `Notre guide ne donne aucune information sur les autres huiles pour ${situation} : nous ne pouvons pas dire qu’elles conviennent.`,
    others:
      "Ces huiles ne figurent pas dans cette liste. Lisez la note de chacune avant de choisir.",
    professional: "Demandez l’avis d’un médecin ou d’un pharmacien avant d’utiliser une huile.",
    professionalBirth:
      "Demandez l’avis d’un médecin, d’une sage-femme ou d’un pharmacien avant d’utiliser une huile.",
    notInCatalogue: (names) =>
      `Nous ne vendons pas d’huile « ${names} » : elle ne fait pas partie de notre catalogue. Dites-moi pour quel besoin, et je chercherai parmi nos huiles.`,
    alsoMissing: (names) => `Nous ne vendons pas d’huile « ${names} ».`,
    generalAdvice: "Conseils généraux",
    offTopic:
      "Je peux seulement vous aider au sujet de LEAFY : nos huiles, leur utilisation, les mélanges, la commande et la livraison. Que souhaitez-vous savoir ?",
    unknown:
      "Je ne sais pas : notre guide ne répond pas à cette question. Contactez-nous sur WhatsApp ou Instagram.",
    fromGuide: "Voici ce que dit notre guide.",
    notMedicine:
      "Nos huiles sont des cosmétiques. Elles ne soignent pas et ne remplacent pas un avis médical.",
    oil: (name) =>
      `l’huile de ${name.toLowerCase()}`
        .replace(/de (?=[aeiouhéè])/, "d’")
        .replace("l’huile de beurre", "le beurre"),
    and: "et",
    situations: {
      pregnancy: "la grossesse",
      breastfeeding: "l’allaitement",
      children: "les enfants",
      "nut-allergy": "une allergie aux fruits à coque",
      "sesame-allergy": "une allergie au sésame",
      "daisy-allergy": "une allergie aux astéracées",
      "marine-allergy": "une allergie aux produits marins",
      "other-allergy": "les allergies",
      "sensitive-skin": "les peaux sensibles",
      eyes: "le contour des yeux",
      "clogged-pores": "les pores qui se bouchent",
      undiluted: "un usage pur",
      ingestion: "l’ingestion",
      "hair-growth": "la pousse des poils et des cheveux",
      medical: "un problème de santé",
    },
  },
  ar: {
    no: (names) => `لا، من فضلك لا تستعمل ${names} في حالتك.`,
    careful: (names) => `يُرجى الحذر عند استعمال ${names}.`,
    guideSays: "يقول دليلنا:",
    avoidList: (situation, names) => `بخصوص ${situation}، لا ينصح دليلنا باستعمال ${names}.`,
    noInformation: (situation) =>
      `لا توجد في دليلنا معلومات عن الزيوت الأخرى بخصوص ${situation}، لذلك لا يمكننا القول إنها مناسبة.`,
    others: "هذه الزيوت ليست ضمن تلك القائمة. اقرأ الملاحظة الخاصة بكل زيت قبل الاختيار.",
    professional: "يُرجى استشارة طبيب أو صيدلي قبل استعمال أي زيت.",
    professionalBirth: "يُرجى استشارة طبيب أو قابلة أو صيدلي قبل استعمال أي زيت.",
    notInCatalogue: (names) =>
      `لا نبيع هذا الزيت (${names})، فهو غير موجود في قائمة منتجاتنا. أخبرني بما تحتاجه وسأبحث لك بين زيوتنا.`,
    alsoMissing: (names) => `لا نبيع هذا الزيت (${names}).`,
    generalAdvice: "نصائح عامة",
    offTopic:
      "يمكنني المساعدة فقط في ما يخص LEAFY: زيوتنا وطريقة استعمالها والخلطات والطلب والتوصيل. ماذا تود أن تعرف؟",
    unknown: "لا أعرف: لا يجيب دليلنا عن هذا السؤال. تواصل معنا عبر واتساب أو إنستغرام.",
    fromGuide: "هذا ما يقوله دليلنا.",
    notMedicine: "زيوتنا مستحضرات تجميل، وهي لا تعالج الأمراض ولا تعوّض الاستشارة الطبية.",
    oil: (name) => (name.startsWith("زبدة") ? name : `زيت ${name}`),
    and: "و",
    situations: {
      pregnancy: "الحمل",
      breastfeeding: "الرضاعة",
      children: "الأطفال",
      "nut-allergy": "حساسية المكسرات",
      "sesame-allergy": "حساسية السمسم",
      "daisy-allergy": "حساسية الأزهار المركبة",
      "marine-allergy": "حساسية المنتجات البحرية",
      "other-allergy": "الحساسية",
      "sensitive-skin": "البشرة الحساسة",
      eyes: "محيط العينين",
      "clogged-pores": "المسام التي تنسد بسهولة",
      undiluted: "الاستعمال دون تخفيف",
      ingestion: "الشرب",
      "hair-growth": "نمو الشعر",
      medical: "الحالات الصحية",
    },
  },
};

/** Who to ask, when the situation calls for it. */
export function professionalAdvice(situations: Situation[], lang: Language): string | null {
  if (!needsProfessional(situations)) return null;
  const birth = situations.includes("pregnancy") || situations.includes("breastfeeding");
  return birth ? PHRASES[lang].professionalBirth : PHRASES[lang].professional;
}

export function joinNames(names: string[], lang: Language): string {
  if (names.length < 2) return names.join("");
  const separator = lang === "ar" ? "، " : ", ";
  const last = lang === "ar" ? ` و${names.at(-1)}` : ` ${PHRASES[lang].and} ${names.at(-1)}`;
  return names.slice(0, -1).join(separator) + last;
}

/** Shown before the first question, in the language of the browser. */
export const EXAMPLES: Record<Language, string[]> = {
  en: [
    "Which oil suits dry ends?",
    "I'm pregnant and I have dandruff. Can I use tea tree oil?",
    "How do I use castor oil on my eyebrows?",
    "How much is delivery to Casablanca?",
  ],
  fr: [
    "Quelle huile pour une peau grasse ?",
    "Je suis enceinte. Puis-je utiliser l’huile d’arbre à thé ?",
    "Comment utiliser l’huile de ricin ?",
    "Combien coûte la livraison à Casablanca ?",
  ],
  ar: [
    "كيف أستعمل زيت الأركان للشعر؟",
    "أنا حامل، هل يمكنني استعمال زيت شجرة الشاي؟",
    "ما هو الزيت المناسب للبشرة الدهنية؟",
    "كم ثمن التوصيل إلى الدار البيضاء؟",
  ],
};
