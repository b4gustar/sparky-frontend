import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { clay, colors, fonts, radius } from "@/constants/theme";
import { playSound } from "@/lib/sound";

import { AppText } from "./AppText";

type Variant = "primary" | "secondary" | "outline" | "white" | "success" | "danger";

// Every button is an ink sticker: bright fill, ink label, ink outline and an ink lip underneath.
const FILLS: Record<Variant, string> = {
  primary: colors.primary,
  secondary: colors.primarySoft,
  outline: colors.white,
  white: colors.white,
  success: "#2BC46F",
  danger: "#F26B6F",
};

interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: "md" | "sm";
  disabled?: boolean;
  loading?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  iconPosition?: "left" | "right";
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Button({
  title,
  onPress,
  variant = "primary",
  size = "md",
  disabled,
  loading,
  icon,
  iconPosition = "right",
  style,
  testID,
}: ButtonProps) {
  const inactive = disabled || loading;
  const off = disabled && !loading;
  const fg = off ? colors.textMuted : colors.ink;
  const rest = size === "sm" ? clay.lip - 1 : clay.lip;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      onPress={() => {
        playSound("tap");
        onPress?.();
      }}
      disabled={inactive}
      style={({ pressed }) => {
        // The face drops onto the lip while pressed; a disabled button lies flat
        const lip = off ? 0 : pressed ? 1 : rest;
        return [
          styles.base,
          size === "sm" && styles.small,
          {
            backgroundColor: off ? colors.surface : FILLS[variant],
            borderColor: off ? "#D9CCBA" : colors.ink,
            boxShadow: lip ? `0px ${lip}px 0px ${colors.ink}` : undefined,
            transform: [{ translateY: rest - lip }],
          },
          style,
        ];
      }}
    >
      {loading ? (
        <ActivityIndicator color={colors.ink} />
      ) : (
        <View style={[styles.content, iconPosition === "left" && styles.reverse]}>
          <AppText style={[styles.label, size === "sm" && styles.labelSmall, { color: fg }]}>{title}</AppText>
          {icon && <Ionicons name={icon} size={size === "sm" ? 17 : 20} color={fg} />}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 54,
    borderRadius: radius.lg,
    borderWidth: clay.outline,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  small: {
    minHeight: 44,
    borderRadius: radius.md,
    paddingHorizontal: 16,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  reverse: {
    flexDirection: "row-reverse",
  },
  label: {
    fontFamily: fonts.black,
    fontSize: 16,
    lineHeight: 22,
  },
  labelSmall: {
    fontSize: 14,
    lineHeight: 19,
  },
});
