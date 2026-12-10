import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius } from "@/constants/theme";

import { AppText } from "./AppText";
import { tr } from "@/i18n/ui";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"] as const;

interface PinPadProps {
  title: string;
  subtitle: string;
  length?: number;
  /** Return false to reject the PIN (the dots shake back to empty with the error). */
  onComplete: (pin: string) => boolean;
  error?: string;
}

/** Numeric keypad for the parent's PIN. */
export function PinPad({ title, subtitle, length = 4, onComplete, error }: PinPadProps) {
  const [pin, setPin] = useState("");
  const [failed, setFailed] = useState(false);

  const press = (key: (typeof KEYS)[number]) => {
    if (key === "") return;
    if (key === "del") {
      setPin((p) => p.slice(0, -1));
      return;
    }
    const next = pin + key;
    if (next.length < length) {
      setFailed(false);
      setPin(next);
      return;
    }
    const ok = onComplete(next);
    setFailed(!ok);
    setPin("");
  };

  return (
    <View style={styles.container}>
      <AppText variant="h2" align="center">
        {title}
      </AppText>
      <AppText variant="body" align="center" color={colors.textSecondary}>
        {subtitle}
      </AppText>
      <View style={styles.dots} accessibilityLabel={tr("Введено {n} из {total}", { n: pin.length, total: length })}>
        {Array.from({ length }).map((_, i) => (
          <View key={i} style={[styles.dot, i < pin.length && styles.dotFilled, failed && styles.dotError]} />
        ))}
      </View>
      <AppText variant="bodySm" align="center" color={colors.error} style={styles.error}>
        {failed && error ? error : " "}
      </AppText>
      <View style={styles.keys}>
        {KEYS.map((key, i) => (
          <Pressable
            key={i}
            onPress={() => press(key)}
            disabled={key === ""}
            accessibilityLabel={key === "del" ? tr("Стереть") : key}
            style={({ pressed }) => [styles.key, key === "" && styles.keyHidden, pressed && styles.keyPressed]}
          >
            {key === "del" ? (
              <Ionicons name="backspace-outline" size={26} color={colors.text} />
            ) : (
              <Text style={styles.keyText}>{key}</Text>
            )}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    gap: 8,
  },
  dots: {
    flexDirection: "row",
    gap: 16,
    marginTop: 18,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.textMuted,
  },
  dotFilled: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dotError: {
    borderColor: colors.error,
  },
  error: {
    minHeight: 20,
  },
  keys: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    width: 276,
    gap: 12,
  },
  key: {
    width: 84,
    height: 64,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  keyHidden: {
    opacity: 0,
  },
  keyPressed: {
    backgroundColor: colors.primarySoft,
  },
  keyText: {
    fontFamily: fonts.bold,
    fontSize: 26,
    color: colors.text,
  },
});
