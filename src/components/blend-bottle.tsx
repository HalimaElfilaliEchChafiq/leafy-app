import { useId } from "react";

/** Tints of the oil layers, from pale to dark, in tokens. */
const LAYERS = ["fill-oil", "fill-gold", "fill-warning-line", "fill-moss"];
/** The rendered glass, in the units of the drawing. */
const IMAGE = { x: -280, y: 0, width: 1200, height: 1380 };
const OIL = { top: 384, height: 826 };
const LABEL = { x: 134, y: 539, width: 372, height: 519 };
/** Inside of the glass, with the label cut out so that its colour stays true. */
const GLASS = `M168 300 128 340 92 380 70 420 58 480 58 1100Q58 1210 170 1212H470Q582 1210 582 1100V480L570 420 548 380 512 340 472 300ZM${LABEL.x} ${LABEL.y}V${LABEL.y + LABEL.height}H${LABEL.x + LABEL.width}V${LABEL.y}Z`;
/** The surface of a layer is a shallow curve, and the layer reaches far below the glass. */
const LAYER = "M40 0Q320 26 600 0V1300H40Z";

type Props = {
  name: string;
  parts: { id: string; name: string; ml: number }[];
  total: number;
  className?: string;
};

/** The rendered 50 ml bottle, with one layer per oil and a label that is written live. */
export function BlendBottle({ name, parts, total, className = "" }: Props) {
  const id = useId();
  const layers = parts.map((part, index) => {
    const filled = parts.slice(0, index + 1).reduce((sum, p) => sum + Math.max(p.ml, 0), 0);
    return {
      id: part.id,
      y: OIL.top + OIL.height * (1 - Math.min(filled / total, 1)),
      tone: LAYERS[index % LAYERS.length],
    };
  });
  const lines = parts.map((p) => `${p.name}, ${p.ml} ml`);
  return (
    <svg
      viewBox="0 0 640 1260"
      role="img"
      aria-label={`Bottle preview: ${name}. ${lines.join("; ") || "empty"}`}
      className={`overflow-visible ${className}`}
    >
      <defs>
        <clipPath id={`${id}-glass`}>
          <path d={GLASS} clipRule="evenodd" />
        </clipPath>
      </defs>
      <image href="/images/scenes/blend-bottle.webp" {...IMAGE} />
      <g clipPath={`url(#${id}-glass)`} className="mix-blend-multiply">
        {/* The top layer comes first: each lower layer is drawn over it. */}
        {layers.toReversed().map((l) => (
          <path
            key={l.id}
            d={LAYER}
            style={{ transform: `translateY(${l.y}px)` }}
            className={`${l.tone} transition-transform duration-[240ms]`}
          />
        ))}
      </g>
      <g transform={`translate(${LABEL.x + 14} ${LABEL.y + 34}) scale(2.6)`}>
        <foreignObject width="132" height="174">
          <div className="flex h-full flex-col items-center justify-between text-center text-ivory">
            <span className="font-display text-sm tracking-[0.24em] text-gold">LEAFY</span>
            <span className="font-display text-lg leading-tight break-words">
              {name || "Your blend"}
            </span>
            <span className="text-[10px] leading-snug">
              {parts.map((p) => p.name).join(", ")}
              <br />
              {total} ml, Fès
            </span>
          </div>
        </foreignObject>
      </g>
    </svg>
  );
}
