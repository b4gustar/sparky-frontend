import { StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "@/constants/theme";
import { formatNumber, sparksWord } from "@/lib/sparks";

import { SparkCoin } from "./illustrations/Rewards";

interface SparksAmountProps {
  value: number;
  size?: number;
  color?: string;
  /** Adds «Спарков» after the number. */
  word?: boolean;
  /** Shows a leading "+" for rewards. */
  signed?: boolean;
}

/** A coin + number, e.g. for rewards (+60) and prices (400). */
export function SparksAmount({ value, size = 15, color = colors.text, word = false, signed = false }: SparksAmountProps) {
  const sign = signed && value > 0 ? "+" : "";
  return (
    <View style={styles.row}>
      <SparkCoin size={Math.round(size * 1.25)} />
      <Text style={[styles.text, { fontSize: size, lineHeight: Math.round(size * 1.3), color }]}>
        {sign}
        {formatNumber(value)}
        {word ? ` ${sparksWord(value)}` : ""}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  text: {
    fontFamily: fonts.extrabold,
  },
});
