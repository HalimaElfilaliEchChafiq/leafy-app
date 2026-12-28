import { Check, ShieldCheck, TriangleAlert } from "lucide-react";
import type { Language } from "@/core/catalog";
import { PHRASES } from "@/server/advisor/phrases";
import type { Step, StepId } from "@/server/advisor/pipeline";

type Words = Record<StepId, string> & {
  checked: string;
  everyAnswer: string;
  rules: string;
  placeholder: string;
  disclaimer: string;
  hit: string;
  nothing: string;
  situation: string;
  noSituation: string;
  guide: string;
  missing: string;
  ruledOut: string;
  allowed: string;
  noProduct: string;
  after: string;
};
export const STEP_TITLES: Record<Language, Words> = {
  en: {
    checked: "How this answer is checked",
    everyAnswer: "How every answer is checked",
    rules: "A language model may write the text. Our rules decide what you see.",
    placeholder: "Ask in English, French or Arabic",
    disclaimer:
      "Cosmetic advice only, from the LEAFY guide. Your messages are not stored in our database.",
    found: "Search the guide",
    precaution: "Look for precautions",
    catalogue: "Check the catalogue",
    answer: "Answer",
    hit: "Found",
    nothing: "Nothing found",
    situation: "Situation",
    noSituation: "No special situation mentioned",
    guide: "Guide",
    missing: "Not in the catalogue",
    ruledOut: "Ruled out",
    allowed: "Allowed",
    noProduct: "No product to check",
    after: "Shown only after every check",
  },
  fr: {
    checked: "Comment cette réponse est vérifiée",
    everyAnswer: "Comment chaque réponse est vérifiée",
    rules: "Un modèle de langage peut rédiger le texte. Nos règles décident de ce que vous voyez.",
    placeholder: "Posez votre question",
    disclaimer:
      "Conseils cosmétiques tirés du guide LEAFY. Vos messages ne sont pas conservés dans notre base de données.",
    found: "Recherche dans le guide",
    precaution: "Recherche des précautions",
    catalogue: "Contrôle du catalogue",
    answer: "Réponse",
    hit: "Trouvé",
    nothing: "Aucun résultat",
    situation: "Situation",
    noSituation: "Aucune situation particulière",
    guide: "Guide",
    missing: "Absent du catalogue",
    ruledOut: "Écarté",
    allowed: "Autorisé",
    noProduct: "Aucun produit à contrôler",
    after: "Affichée seulement après tous les contrôles",
  },
  ar: {
    checked: "كيف يتم التحقق من هذه الإجابة",
    everyAnswer: "كيف يتم التحقق من كل إجابة",
    rules: "قد يكتب النص نموذج لغوي، لكن قواعدنا هي التي تحدد ما تراه.",
    placeholder: "اكتب سؤالك",
    disclaimer: "نصائح تجميلية فقط من دليل LEAFY. لا نحفظ رسائلك في قاعدة بياناتنا.",
    found: "البحث في الدليل",
    precaution: "البحث عن الاحتياطات",
    catalogue: "مراجعة قائمة المنتجات",
    answer: "الإجابة",
    hit: "تم العثور على",
    nothing: "لا توجد نتائج",
    situation: "الحالة",
    noSituation: "لم تُذكر أي حالة خاصة",
    guide: "الدليل",
    missing: "غير موجود في منتجاتنا",
    ruledOut: "مستبعد",
    allowed: "مسموح",
    noProduct: "لا يوجد منتج للمراجعة",
    after: "تظهر فقط بعد كل المراجعات",
  },
};
const ORDER: StepId[] = ["found", "precaution", "catalogue", "answer"];

function describe(step: Step, lang: Language): { text: string[]; alert: boolean } {
  const say = STEP_TITLES[lang];
  const line = (title: string, text: string) => `${title}${lang === "fr" ? " :" : ":"} ${text}`;
  const list = (items: string[]) => items.join(lang === "ar" ? "، " : ", ");
  switch (step.id) {
    case "found":
      return {
        text: step.headings.length ? step.headings.map((h) => line(say.hit, h)) : [say.nothing],
        alert: false,
      };
    case "precaution":
      if (step.situations.length === 0) return { text: [say.noSituation], alert: false };
      return {
        text: [
          line(say.situation, list(step.situations.map((s) => PHRASES[lang].situations[s]))),
          ...step.lines.map((l) => line(say.guide, l)),
        ],
        alert: true,
      };
    case "catalogue": {
      const lines = [
        ...step.missing.map((m) => line(say.missing, m)),
        ...step.removed.map((name) => line(say.ruledOut, name)),
        ...(step.kept.length ? [line(say.allowed, list(step.kept))] : []),
      ];
      return {
        text: lines.length ? lines : [say.noProduct],
        alert: step.missing.length + step.removed.length > 0,
      };
    }
    case "answer":
      return { text: [say.after], alert: false };
  }
}

type Props = { steps: Step[]; busy: boolean; lang?: Language };

/** The path of one answer, filled in as the server reports each step. */
export function CheckSteps({ steps, busy, lang = "en" }: Props) {
  const reached = steps.length;
  return (
    <ol
      lang={lang}
      dir={lang === "ar" ? "rtl" : "ltr"}
      className="border-s-4 border-warning-line bg-warning-ground px-5 py-5"
    >
      {ORDER.map((id, index) => {
        const step = steps.find((s) => s.id === id);
        const result = step && describe(step, lang);
        const Icon = result?.alert ? TriangleAlert : id === "answer" ? ShieldCheck : Check;
        return (
          <li
            key={id}
            className="grid grid-cols-[1.75rem_1fr] gap-3 pb-5 last:pb-0"
            aria-current={busy && index === reached ? "step" : undefined}
          >
            <span
              className={`grid size-7 place-items-center rounded-full text-sm font-bold ${step ? (result!.alert ? "bg-warning text-white" : "bg-forest text-ivory") : "border border-line text-soft"} ${busy && index === reached ? "animate-pulse border-warning" : ""}`}
            >
              {step ? <Icon aria-hidden strokeWidth={1.75} className="size-4" /> : index + 1}
            </span>
            <div className={step ? "" : "text-soft"}>
              <p className="text-sm font-bold">{STEP_TITLES[lang][id]}</p>
              {result?.text.map((line) => (
                <p key={line} className="animate-[rise_240ms_var(--ease-out)] text-sm break-words">
                  <bdi>{line}</bdi>
                </p>
              ))}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
