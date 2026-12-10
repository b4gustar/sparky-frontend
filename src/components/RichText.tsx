import { StyleSheet, Text, View } from "react-native";

import { colors, fonts, typography } from "@/constants/theme";
import { langFromFence } from "@/lib/highlight";
import { CodeLang } from "@/types/learning";

import { CodeBlock } from "./CodeBlock";

// A small Markdown subset for lesson theory and mentor replies:
// paragraphs, **bold**, `inline code`, lists, headings and ``` code fences.

type Block =
  | { type: "code"; lang: CodeLang; code: string }
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "list"; ordered: boolean; items: string[] };

const LIST_ITEM = /^\s*(?:[-*•]|(\d+)[.)])\s+(.*)$/;

function parseTextBlocks(src: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flush = () => {
    if (paragraph.length) blocks.push({ type: "paragraph", text: paragraph.join("\n") });
    if (list) blocks.push({ type: "list", ...list });
    paragraph = [];
    list = null;
  };

  for (const raw of src.split("\n")) {
    const line = raw.trimEnd();
    const item = LIST_ITEM.exec(line);
    if (!line.trim()) {
      flush();
    } else if (/^#{1,6}\s+/.test(line)) {
      flush();
      blocks.push({ type: "heading", text: line.replace(/^#{1,6}\s+/, "") });
    } else if (item) {
      const ordered = Boolean(item[1]);
      if (paragraph.length || (list && list.ordered !== ordered)) flush();
      list = list ?? { ordered, items: [] };
      list.items.push(item[2]);
    } else if (list && /^\s{2,}/.test(raw)) {
      list.items[list.items.length - 1] += ` ${line.trim()}`;
    } else {
      if (list) flush();
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}

export function parseRichText(src: string, defaultLang: CodeLang = "text"): Block[] {
  const blocks: Block[] = [];
  const fence = /```([\w+-]*)[^\n]*\n?([\s\S]*?)(?:```|$)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = fence.exec(src)) !== null) {
    if (match.index > last) blocks.push(...parseTextBlocks(src.slice(last, match.index)));
    const code = match[2].replace(/\n+$/, "");
    if (code.trim()) {
      blocks.push({ type: "code", lang: match[1] ? langFromFence(match[1]) : defaultLang, code });
    }
    last = fence.lastIndex;
    if (match[0].length === 0) fence.lastIndex++;
  }
  if (last < src.length) blocks.push(...parseTextBlocks(src.slice(last)));
  return blocks;
}

interface RichTextProps {
  text: string;
  /** "dark" renders on a dark background. */
  tone?: "light" | "dark";
  size?: "body" | "bodyLg";
  defaultLang?: CodeLang;
  copyableCode?: boolean;
}

export function RichText({ text, tone = "light", size = "body", defaultLang = "text", copyableCode }: RichTextProps) {
  const base = typography[size];
  const textColor = tone === "dark" ? colors.white : colors.text;

  const inline = (value: string) =>
    value.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g).map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        return (
          <Text key={i} style={{ fontFamily: fonts.bold }}>
            {part.slice(2, -2)}
          </Text>
        );
      }
      if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
        return (
          <Text key={i} style={[styles.inlineCode, tone === "dark" ? styles.inlineCodeDark : styles.inlineCodeLight]}>
            {` ${part.slice(1, -1)} `}
          </Text>
        );
      }
      return part;
    });

  return (
    <View style={styles.container}>
      {parseRichText(text, defaultLang).map((block, i) => {
        switch (block.type) {
          case "code":
            return <CodeBlock key={i} code={block.code} lang={block.lang} copyable={copyableCode} fontSize={12.5} />;
          case "heading":
            return (
              <Text key={i} style={[base, { color: textColor, fontFamily: fonts.extrabold }]}>
                {inline(block.text)}
              </Text>
            );
          case "list":
            return (
              <View key={i} style={styles.list}>
                {block.items.map((item, j) => (
                  <View key={j} style={styles.listItem}>
                    <Text style={[base, styles.bullet, { color: tone === "dark" ? colors.white : colors.primaryDark }]}>
                      {block.ordered ? `${j + 1}.` : "•"}
                    </Text>
                    <Text style={[base, styles.listText, { color: textColor }]}>{inline(item)}</Text>
                  </View>
                ))}
              </View>
            );
          default:
            return (
              <Text key={i} style={[base, { color: textColor }]}>
                {inline(block.text)}
              </Text>
            );
        }
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  inlineCode: {
    fontFamily: fonts.mono,
    fontSize: 13,
  },
  inlineCodeLight: {
    backgroundColor: colors.primarySoft,
    color: colors.primaryDark,
  },
  inlineCodeDark: {
    backgroundColor: "rgba(255,255,255,0.2)",
    color: colors.white,
  },
  list: {
    gap: 6,
  },
  listItem: {
    flexDirection: "row",
    gap: 8,
  },
  bullet: {
    fontFamily: fonts.bold,
    minWidth: 14,
  },
  listText: {
    flex: 1,
  },
});
