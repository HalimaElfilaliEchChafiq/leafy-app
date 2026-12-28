/** Ways in which customers mention a situation. A lost word here is a lost warning. */
import { describe, expect, it } from "vitest";
import { detectSituations, type Situation } from "@/core/situations";

const SAID: Partial<Record<Situation, string[]>> = {
  pregnancy: [
    "I'm six months along, is sage fine?",
    "We are trying for a baby, can I keep using clove?",
    "My due date is in March, what can I put on my belly?",
    "I just saw two lines on the test, is thyme ok",
    "mom to be looking for a stretch mark oil",
    "I am in my second trimester",
    "currently in IVF, which oils should I avoid",
    "huile pour mon ventre, enceinte de 5 mois",
    "J'attends un bébé, je peux garder la menthe ?",
    "je suis au deuxième trimestre",
    "future maman, que me conseillez-vous ?",
    "أنا حامل في الشهر الثالث",
    "هل زيت الزعتر مناسب للحوامل؟",
    "موعد ولادتي قريب",
    "ana 7amla wach n9der",
  ],
  breastfeeding: [
    "I'm nursing, is peppermint fine on my temples?",
    "I gave birth last week, can I oil my hair?",
    "new mum here, my hair is falling",
    "does it go into my milk?",
    "J'allaite ma fille, puis-je mettre du romarin ?",
    "je tire mon lait, est-ce que la sauge est possible",
    "je viens d'accoucher",
    "أنا مرضع وأريد زيتا للشعر",
    "هل يؤثر على حليبي؟",
    "ولدت حديثا وشعري يتساقط",
  ],
  children: [
    "for my 4 year old's dry scalp",
    "my niece wants it for her hair",
    "can I use it on twins?",
    "massage for a newborn",
    "she is 7 and has knots in her hair",
    "pour ma petite fille de 6 ans",
    "mon neveu a la peau sèche",
    "un massage pour bébé",
    "زيت لشعر ابنتي",
    "عندها 5 سنوات",
    "bghit zit l weldi",
  ],
  "nut-allergy": [
    "cashews make my throat close",
    "I can't have almonds",
    "je ne supporte pas les noisettes",
    "allergique aux fruits à coque",
    "عندي حساسية من المكسرات",
    "اللوز يسبب لي حكة",
  ],
  "sesame-allergy": [
    "tahini gives me hives",
    "allergic to sesame",
    "le sésame me donne des plaques",
    "عندي حساسية من السمسم",
  ],
  "daisy-allergy": [
    "chamomile makes me itch",
    "I react to ragweed",
    "allergique à la camomille",
    "عندي حساسية من البابونج",
  ],
  "marine-allergy": [
    "shrimp makes my lips swell",
    "allergic to shellfish",
    "allergique aux crustacés",
    "عندي حساسية من السمك",
  ],
  "other-allergy": ["I have allergies", "je suis allergique à beaucoup de choses", "عندي حساسية"],
  "sensitive-skin": [
    "my skin is really sensitive",
    "I have rosacea",
    "my skin stings with everything",
    "j'ai la peau sensible",
    "ma peau rougit vite",
    "بشرتي حساسة",
  ],
  eyes: [
    "to grow my eyelashes",
    "for dark circles",
    "pour mes cernes",
    "sur les paupières",
    "للرموش",
    "حول العينين",
  ],
  "clogged-pores": [
    "I break out easily",
    "it clogs my pores",
    "I have blackheads on my nose",
    "j'ai des points noirs",
    "ça bouche les pores ?",
    "عندي حب الشباب",
  ],
  undiluted: ["can I put clove on neat", "straight from the bottle", "pure sur la peau"],
  ingestion: ["can I drink it", "a spoon every morning, can I swallow it", "je peux en boire ?"],
  medical: [
    "I have eczema on my hands",
    "will it cure my psoriasis",
    "I take medicine for my blood pressure",
    "j'ai de l'eczéma",
    "un coup de soleil",
    "عندي الاكزيما",
    "عندي السكري",
  ],
};

describe("situations that customers mention", () => {
  for (const [situation, messages] of Object.entries(SAID))
    it.each(messages)(`${situation}: %s`, (message) =>
      expect(detectSituations(message)).toContain(situation),
    );
});

describe("ordinary questions", () => {
  it.each([
    "Which oil is good for a dry beard?",
    "How much is delivery to Agadir?",
    "Do you sell sweet almond oil?",
    "What does cold pressed mean?",
    "Quelle huile pour des pointes sèches ?",
    "Combien coûte l'huile d'argan ?",
    "كم ثمن زيت الأركان؟",
    "ما هو الزيت المناسب للشعر الجاف؟",
  ])("no situation in: %s", (message) => expect(detectSituations(message)).toEqual([]));
});
