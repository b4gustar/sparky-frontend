import { CodeLang } from "@/types/learning";

// A tiny line-based highlighter — enough for short lesson snippets.

export type TokenType =
  | "plain"
  | "keyword"
  | "string"
  | "number"
  | "comment"
  | "func"
  | "builtin"
  | "tag"
  | "attr"
  | "punct"
  | "blank";

export interface Token {
  type: TokenType;
  text: string;
}

type Rule = [TokenType, string];

const DQ_STRING = '"(?:[^"\\\\]|\\\\.)*"';
const SQ_STRING = "'(?:[^'\\\\]|\\\\.)*'";
const NUMBER: Rule = ["number", "\\b\\d+(?:\\.\\d+)?\\b"];
const CALL: Rule = ["func", "\\b[A-Za-z_][\\w]*(?=\\s*\\()"];

const words = (list: string) => `\\b(?:${list.trim().split(/\s+/).join("|")})\\b`;

const RULES: Record<CodeLang, Rule[]> = {
  python: [
    ["comment", "#.*"],
    ["string", `[fF]?(?:${DQ_STRING}|${SQ_STRING})`],
    ["keyword", words("and as break class continue def elif else for from if import in is not or pass return while with True False None")],
    ["builtin", words("print input int str float len range list dict")],
    CALL,
    NUMBER,
    ["punct", "[()\\[\\]{}:,.=+\\-*/%<>!]+"],
  ],
  javascript: [
    ["comment", "\\/\\/.*"],
    ["string", `${DQ_STRING}|${SQ_STRING}|\`(?:[^\`\\\\]|\\\\.)*\``],
    ["keyword", words("const let var function return if else for while do break continue new class this typeof of in true false null undefined switch case default async await try catch")],
    ["builtin", words("console document Math window alert JSON Array")],
    CALL,
    NUMBER,
    ["punct", "[()\\[\\]{}:;,.=+\\-*/%<>!&|?]+"],
  ],
  html: [
    ["comment", "<!--.*?-->"],
    ["tag", "<\\/?[a-zA-Z][\\w-]*|\\/?>"],
    ["attr", "\\b[a-zA-Z-]+(?==)"],
    ["string", `${DQ_STRING}|${SQ_STRING}`],
    ["punct", "="],
  ],
  css: [
    ["comment", "\\/\\*.*?\\*\\/"],
    ["tag", "[.#]?[a-zA-Z][\\w-]*(?=\\s*\\{)"],
    ["attr", "[a-z-]+(?=\\s*:)"],
    ["number", "#[0-9a-fA-F]{3,8}\\b|-?\\d+(?:\\.\\d+)?(?:px|em|rem|%|vh|vw|s)?"],
    ["string", `${DQ_STRING}|${SQ_STRING}`],
    ["punct", "[{}:;,()]"],
  ],
  lua: [
    ["comment", "--.*"],
    ["string", `${DQ_STRING}|${SQ_STRING}`],
    ["keyword", words("and break do else elseif end false for function if in local nil not or repeat return then true until while")],
    ["builtin", words("print game workspace Instance script task wait Vector3 Color3 BrickColor math string table")],
    CALL,
    NUMBER,
    ["punct", "[()\\[\\]{}:,.=+\\-*/%<>~#]+"],
  ],
  cpp: [
    ["comment", "\\/\\/.*"],
    ["string", `${DQ_STRING}|${SQ_STRING}`],
    ["keyword", "#include\\b|" + words("int double float char bool void return if else for while do break continue struct class public private const auto true false using namespace std long string vector")],
    ["builtin", words("cout cin endl main size push_back sort max min")],
    CALL,
    NUMBER,
    ["punct", "[()\\[\\]{}:;,.=+\\-*/%<>!&|]+"],
  ],
  csharp: [
    ["comment", "\\/\\/.*"],
    ["string", `\\$?${DQ_STRING}`],
    ["keyword", words("using public private protected class void int float double bool string var new return if else for foreach in while break continue static true false null this override")],
    ["builtin", words("Debug Log Input Time Vector3 Transform GameObject Rigidbody MonoBehaviour Update Start Mathf")],
    CALL,
    NUMBER,
    ["punct", "[()\\[\\]{}:;,.=+\\-*/%<>!&|]+"],
  ],
  java: [
    ["comment", "\\/\\/.*"],
    ["string", `${DQ_STRING}|${SQ_STRING}`],
    ["keyword", words("public private protected class static void int double boolean String new return if else for while break continue extends implements import package true false null this final")],
    ["builtin", words("System out println Math Player Bukkit")],
    CALL,
    NUMBER,
    ["punct", "[()\\[\\]{}:;,.=+\\-*/%<>!&|@]+"],
  ],
  // Requests to an AI chat: "Роль:"-style labels and quoted examples stand out.
  prompt: [
    ["keyword", "^[А-ЯЁA-Z][А-ЯЁа-яёA-Za-z ]{1,24}:"],
    ["string", `«[^»]*»|${DQ_STRING}`],
  ],
  text: [],
};

const compiled = new Map<CodeLang, RegExp>();

function getRegex(lang: CodeLang): RegExp {
  let regex = compiled.get(lang);
  if (!regex) {
    regex = new RegExp(RULES[lang].map(([, source]) => `(${source})`).join("|"), "g");
    compiled.set(lang, regex);
  }
  return regex;
}

// Blanks (`___`) are masked with private-use characters before tokenizing, so a
// blank inside a string keeps the string's color on both sides of the gap.
const MASK = "\uE000";

function tokenizeRaw(line: string, lang: CodeLang): Token[] {
  const rules = RULES[lang];
  if (rules.length === 0) return [{ type: "plain", text: line }];

  const regex = getRegex(lang);
  const tokens: Token[] = [];
  let last = 0;

  regex.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(line)) !== null) {
    if (match[0].length === 0) {
      regex.lastIndex++;
      continue;
    }
    if (match.index > last) tokens.push({ type: "plain", text: line.slice(last, match.index) });
    const ruleIndex = match.slice(1).findIndex((group) => group !== undefined);
    tokens.push({ type: rules[ruleIndex]?.[0] ?? "plain", text: match[0] });
    last = match.index + match[0].length;
  }
  if (last < line.length) tokens.push({ type: "plain", text: line.slice(last) });
  return tokens;
}

export function tokenizeLine(line: string, lang: CodeLang): Token[] {
  const masked = line.replace(/_{3,}/g, (m) => MASK.repeat(m.length));
  return tokenizeRaw(masked, lang).flatMap((token) => {
    if (!token.text.includes(MASK)) return [token];
    return token.text
      .split(new RegExp(`(${MASK}+)`))
      .filter(Boolean)
      .map((part): Token => (part.startsWith(MASK) ? { type: "blank", text: "___" } : { type: token.type, text: part }));
  });
}

export function langFromFence(tag: string | undefined): CodeLang {
  switch ((tag ?? "").toLowerCase()) {
    case "py":
    case "python":
      return "python";
    case "js":
    case "javascript":
    case "jsx":
    case "ts":
    case "typescript":
      return "javascript";
    case "html":
    case "xml":
      return "html";
    case "css":
      return "css";
    case "lua":
    case "luau":
      return "lua";
    case "cpp":
    case "c++":
    case "c":
      return "cpp";
    case "cs":
    case "csharp":
    case "c#":
      return "csharp";
    case "java":
      return "java";
    default:
      return "text";
  }
}

export const FILE_NAMES: Record<CodeLang, string> = {
  python: "main.py",
  javascript: "script.js",
  html: "index.html",
  css: "style.css",
  lua: "Script.lua",
  cpp: "main.cpp",
  csharp: "Player.cs",
  java: "Main.java",
  prompt: "prompt.txt",
  text: "code",
};
