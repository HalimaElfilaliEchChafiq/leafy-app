/** Repository guards: emojis, banned copy, stray colours, languages and private files. */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{1F1E6}-\u{1F1FF}]/u;
const BANNED = [
  "lorem",
  "ipsum",
  "welcome to",
  "seamless",
  "revolutioni[sz]e",
  "cutting-edge",
  "unleash",
  "\\bv2\\b(?!\\.\\d)",
  "version 2\\b",
  "revamp(ed)?",
  "rewrit(e|ten)",
  "rebuilt",
  "redesign(ed)?",
  "new version",
  "old version",
  "\\blegacy\\b",
  "previous version",
  "migrated from",
  "\\bTODO\\b",
  "\\bFIXME\\b",
].map((w) => new RegExp(w, "i"));
/** Files that must name the words they forbid. */
const GUARD_FILES = new Set(["scripts/check_repo.mjs", ".gitignore"]);
const FRENCH =
  /\b(huile|cheveux|peau|avec|pour|livraison|votre|notre|sont|dans)\b|[œç]|[\u0600-\u06FF]/i;
/** The knowledge base and the advisor work in three languages by design. */
const MULTILINGUAL = [
  /^content\//,
  /^src\/core\/(safety|situations|kb|language|mentions|text|pricing|search)\.ts$/,
  /^src\/server\/advisor\/phrases\.ts$/,
  /^tests\//,
  /^scripts\/evaluate\.ts$/,
  /^src\/components\/advisor\//,
  /^src\/app\/advisor\//,
  /^src\/stories\/fixtures\.ts$/,
];
const HEX = /#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/i;
const HEX_ALLOWED = [
  /^src\/app\/(globals\.css|icon\.svg)$/,
  /^scripts\/render\//,
  /^src\/lib\/tokens\.ts$/,
  /^docs\//,
];
const FORBIDDEN_PATHS = [
  /(^|\/)(CLAUDE|AGENTS)\.md$/,
  /^\.mission\//,
  /^\.claude\//,
  /^skills-lock\.json$/,
  /(^|\/)\.env(\.(?!example$).*)?$/,
  /\.(mp4|webm|gif|wav|gguf|safetensors|onnx|dump|log|blend)$/,
  /(^|\/)(node_modules|\.venv|__pycache__|\.next|reports)\//,
];
const PERSONAL = [
  /\+212[\s\d]{9,}/,
  /C:\\Users\\/i,
  /\/Users\/[A-Z]/,
  /[\w.]+@(gmail|hotmail|outlook|yahoo)\./i,
];
const BINARY = /\.(png|jpe?g|webp|avif|ico|woff2?|ttf|otf)$/;
const GENERATED = new Set(["pnpm-lock.yaml"]);

const problems = [];
const messageFile = process.argv[2] === "--message" ? process.argv[3] : null;

function checkProse(name, text) {
  text.split("\n").forEach((line, i) => {
    const at = `${name}:${i + 1}`;
    if (EMOJI.test(line)) problems.push(`${at} emoji`);
    const banned = BANNED.find((w) => w.test(line));
    if (banned && !GUARD_FILES.has(name)) problems.push(`${at} banned wording ${banned}`);
  });
}

if (messageFile) {
  checkProse("commit message", readFileSync(messageFile, "utf8"));
} else {
  const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], {
    encoding: "utf8",
  })
    .split("\n")
    .filter(Boolean);
  for (const file of new Set(files)) {
    if (FORBIDDEN_PATHS.some((p) => p.test(file))) problems.push(`${file} must not be tracked`);
    if (BINARY.test(file) || GENERATED.has(file)) continue;
    let text;
    try {
      text = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    checkProse(file, text);
    text.split("\n").forEach((line, i) => {
      const at = `${file}:${i + 1}`;
      if (!GUARD_FILES.has(file) && PERSONAL.some((p) => p.test(line)))
        problems.push(`${at} personal data or local path`);
      if (
        /^(src|content|docs|scripts|README)/.test(file) &&
        !MULTILINGUAL.some((p) => p.test(file)) &&
        !GUARD_FILES.has(file) &&
        FRENCH.test(line)
      )
        problems.push(`${at} text that is not English`);
      if (/^src\//.test(file) && !HEX_ALLOWED.some((p) => p.test(file)) && HEX.test(line))
        problems.push(`${at} colour outside the design tokens`);
      if (/^src\//.test(file) && /console\.log|debugger\b/.test(line))
        problems.push(`${at} debug statement`);
    });
  }
}
if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.info(messageFile ? "Commit message is fine." : "Repository checks passed.");
