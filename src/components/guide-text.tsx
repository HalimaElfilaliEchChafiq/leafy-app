import { Fragment } from "react";
import { isPrecautionHeading } from "@/core/kb";

/** Draws the small markdown subset that the guide uses: headings, bullets and paragraphs. */
export function GuideText({ body }: { body: string }) {
  const blocks = body
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  let precautions = false;
  return blocks.map((block, index) => {
    const lines = block.split("\n");
    if (lines[0]!.startsWith("### ")) {
      const [heading, ...rest] = lines;
      precautions = isPrecautionHeading(heading!.slice(4));
      return (
        <Fragment key={index}>
          <h2 className="mt-8 font-sans text-base font-bold">{heading!.slice(4)}</h2>
          {rest.length > 0 && <Lines lines={rest} alert={precautions} />}
        </Fragment>
      );
    }
    return <Lines key={index} lines={lines} alert={precautions} />;
  });
}

function Lines({ lines, alert }: { lines: string[]; alert: boolean }) {
  return (
    <div
      className={`mt-3 space-y-1.5 ${alert ? "border-s-4 border-warning-line bg-warning-ground px-4 py-3" : ""}`}
    >
      {lines.map((line, i) =>
        /^\s*- /.test(line) ? (
          <p
            key={i}
            className={`relative ps-5 before:absolute before:start-0 before:top-[0.85em] before:h-px before:w-2.5 before:bg-gold-ink ${/^\s{2,}/.test(line) ? "ms-5" : ""}`}
          >
            {line.replace(/^\s*- /, "")}
          </p>
        ) : (
          <p key={i}>{line}</p>
        ),
      )}
    </div>
  );
}
