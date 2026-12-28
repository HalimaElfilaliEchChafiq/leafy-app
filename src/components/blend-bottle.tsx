import { displayName, type Product } from "@/core/catalog";

/** Tints of the oil layers, from pale to dark, in tokens. */
const LAYERS = ["fill-gold", "fill-line", "fill-warning-line", "fill-moss"];
const BODY = { x: 40, y: 150, width: 220, height: 300 };

type Props = { name: string; parts: { product: Product; ml: number }[]; total: number };

/** Clear bottle with one layer per oil and a label that is written live. */
export function BlendBottle({ name, parts, total }: Props) {
  const layers = parts.map(({ product, ml }, index) => {
    const height = (Math.max(ml, 0) / total) * BODY.height;
    const below = parts
      .slice(0, index)
      .reduce((sum, p) => sum + (Math.max(p.ml, 0) / total) * BODY.height, 0);
    return {
      id: product.id,
      height,
      y: BODY.y + BODY.height - below - height,
      tone: LAYERS[index % LAYERS.length],
    };
  });
  const lines = parts.map((p) => `${displayName(p.product)}, ${p.ml} ml`);
  return (
    <svg
      viewBox="0 0 300 470"
      role="img"
      aria-label={`Bottle preview: ${name}. ${lines.join("; ") || "empty"}`}
      className="mx-auto h-full max-h-[34rem] w-full"
    >
      <defs>
        <clipPath id="body">
          <path d="M108 112v14c0 16-68 18-68 62v226c0 20 10 32 30 32h160c20 0 30-12 30-32V188c0-44-68-46-68-62v-14z" />
        </clipPath>
      </defs>
      <rect x="98" y="28" width="104" height="82" rx="5" className="fill-gold" />
      <rect x="98" y="92" width="104" height="2" className="fill-gold-ink" />
      <g clipPath="url(#body)">
        <rect x="0" y="100" width="300" height="370" className="fill-paper" />
        {layers.map((l) => (
          <rect
            key={l.id}
            x={0}
            width={300}
            y={0}
            height={1}
            style={{ transform: `translateY(${l.y}px) scaleY(${l.height})` }}
            className={`${l.tone} transition-transform duration-[240ms]`}
          />
        ))}
      </g>
      <path
        d="M108 112v14c0 16-68 18-68 62v226c0 20 10 32 30 32h160c20 0 30-12 30-32V188c0-44-68-46-68-62v-14z"
        className="fill-none stroke-forest"
        strokeWidth="1.5"
      />
      <rect x="40.75" y="214" width="218.5" height="176" className="fill-forest" />
      <path d="M41 221H259M41 383H259" className="stroke-gold" strokeWidth="1" />
      <foreignObject x="46" y="226" width="208" height="152">
        <div className="flex h-full flex-col items-center justify-between py-1 text-center text-ivory">
          <span className="font-display text-sm tracking-[0.24em] text-gold">LEAFY</span>
          <span className="font-display text-lg leading-tight break-words">
            {name || "Your blend"}
          </span>
          <span className="text-[10px] leading-snug">
            {parts.map((p) => p.product.name.en.replace(/ \(.*/, "")).join(", ")}
            <br />
            {total} ml, Fès
          </span>
        </div>
      </foreignObject>
    </svg>
  );
}
