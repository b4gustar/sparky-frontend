import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { codeColors, colors, fonts, radius } from "@/constants/theme";
import { FILE_NAMES, Token, tokenizeLine } from "@/lib/highlight";
import { CodeLang } from "@/types/learning";
import { useLessonText } from "@/lib/lessonText";

export type BlankState = "empty" | "filled" | "correct" | "wrong";

interface CodeBlockProps {
  code: string;
  lang: CodeLang;
  /** Content of the `___` gap in fill-in-the-blank exercises. */
  blank?: { value: string | null; state: BlankState };
  header?: boolean;
  copyable?: boolean;
  fontSize?: number;
}

const BLANK_COLORS: Record<BlankState, { bg: string; fg: string }> = {
  empty: { bg: codeColors.blank, fg: "#9AA0B0" },
  filled: { bg: colors.primary, fg: colors.onPrimary },
  correct: { bg: colors.success, fg: colors.white },
  wrong: { bg: colors.error, fg: colors.white },
};

export function CodeBlock({ code, lang, blank, header = true, copyable = false, fontSize = 13.5 }: CodeBlockProps) {
  const t = useLessonText();
  const [copied, setCopied] = useState(false);
  const lines = code.replace(/\n+$/, "").split("\n");
  const lineHeight = Math.round(fontSize * 1.6);

  const copy = async () => {
    await Clipboard.setStringAsync(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const renderToken = (token: Token, key: number) => {
    if (token.type === "blank") {
      const state = blank?.state ?? "empty";
      const palette = BLANK_COLORS[state];
      const label = blank?.value ? ` ${blank.value} ` : "  ?  ";
      return (
        <Text key={key} style={[styles.blank, { backgroundColor: palette.bg, color: palette.fg }]}>
          {label}
        </Text>
      );
    }
    return (
      <Text key={key} style={{ color: codeColors[token.type] }}>
        {token.text}
      </Text>
    );
  };

  return (
    <View style={styles.container}>
      {header && (
        <View style={styles.header}>
          <View style={styles.dots}>
            {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
              <View key={c} style={[styles.dot, { backgroundColor: c }]} />
            ))}
          </View>
          <Text style={styles.fileName}>{FILE_NAMES[lang]}</Text>
          {copyable ? (
            <Pressable onPress={copy} hitSlop={8} style={styles.copy} accessibilityLabel={t.copy}>
              <Ionicons name={copied ? "checkmark" : "copy-outline"} size={13} color={codeColors.comment} />
              <Text style={styles.copyText}>{copied ? t.copied : t.copy}</Text>
            </Pressable>
          ) : (
            <View style={styles.headerSpacer} />
          )}
        </View>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View>
          {lines.map((line, i) => (
            <View key={i} style={styles.line}>
              {lines.length > 1 && (
                <Text style={[styles.lineNo, { fontSize: fontSize - 1.5, lineHeight }]}>{i + 1}</Text>
              )}
              <Text style={[styles.code, { fontSize, lineHeight }]}>
                {line.length === 0 ? " " : tokenizeLine(line, lang).map(renderToken)}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

/** A single highlighted line without the editor chrome (used by "order" exercises). */
export function CodeLine({ line, lang, fontSize = 13 }: { line: string; lang: CodeLang; fontSize?: number }) {
  return (
    <Text style={[styles.code, { fontSize, lineHeight: Math.round(fontSize * 1.5) }]}>
      {tokenizeLine(line, lang).map((token, i) => (
        <Text key={i} style={{ color: codeColors[token.type === "blank" ? "plain" : token.type] }}>
          {token.text}
        </Text>
      ))}
    </Text>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: codeColors.background,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.ink,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: codeColors.header,
  },
  dots: {
    flexDirection: "row",
    gap: 6,
    width: 72,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  fileName: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: codeColors.comment,
  },
  headerSpacer: {
    width: 72,
  },
  copy: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    width: 72,
    justifyContent: "flex-end",
  },
  copyText: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: codeColors.comment,
  },
  scroll: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  line: {
    flexDirection: "row",
  },
  lineNo: {
    width: 22,
    marginRight: 10,
    textAlign: "right",
    fontFamily: fonts.mono,
    color: codeColors.gutter,
  },
  code: {
    fontFamily: fonts.mono,
    color: codeColors.plain,
  },
  blank: {
    fontFamily: fonts.monoBold,
    borderRadius: 4,
  },
});
