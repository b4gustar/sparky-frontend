import type { ReactNode } from "react";
import { StyleSheet, Text, TextProps } from "react-native";

import { colors, DISPLAY_VARIANTS, fonts, FontWeightName, typography, TypographyVariant } from "@/constants/theme";

interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: string;
  weight?: FontWeightName;
  align?: "left" | "center" | "right";
}

/** On display variants (h1–h3) a text weight picks the matching Unbounded weight. */
const DISPLAY_WEIGHT: Partial<Record<FontWeightName, string>> = {
  medium: fonts.displayMedium,
  semibold: fonts.displaySemibold,
  bold: fonts.displayBold,
  extrabold: fonts.displayBold,
  black: fonts.displayBlack,
};

/** Kazakh letters that Unbounded doesn't have (it only has І і): such titles go in Nunito Black. */
const NOT_IN_DISPLAY_FONT = /[ӘәҒғҚқҢңӨөҰұҮүҺһ]/;

/** True when a title has Kazakh letters the display font (Unbounded) can't draw. */
export function needsKazakhFont(text: string): boolean {
  return NOT_IN_DISPLAY_FONT.test(text);
}

function plainText(children: ReactNode): string {
  if (typeof children === "string" || typeof children === "number") return String(children);
  if (Array.isArray(children)) return children.map(plainText).join("");
  return "";
}

/** Text with the Sparky type scale (display, h1…caption): Unbounded for titles, Nunito for text. */
export function AppText({ variant = "body", color, weight, align, style, ...rest }: AppTextProps) {
  const family = weight ? (DISPLAY_VARIANTS.includes(variant) ? DISPLAY_WEIGHT[weight] : undefined) ?? fonts[weight] : undefined;
  const finalFamily = StyleSheet.flatten([typography[variant], family ? { fontFamily: family } : null, style])?.fontFamily;
  const kazakh = typeof finalFamily === "string" && finalFamily.startsWith("Unbounded") && needsKazakhFont(plainText(rest.children));
  return (
    <Text
      {...rest}
      style={[
        typography[variant],
        { color: color ?? (variant === "caption" ? colors.textSecondary : colors.text) },
        family && { fontFamily: family },
        align && { textAlign: align },
        style,
        kazakh && styles.kazakh,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  kazakh: {
    fontFamily: fonts.black,
    letterSpacing: 0,
  },
});
