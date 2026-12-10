import { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius } from "@/constants/theme";

interface SocialButtonProps {
  icon: ReactNode;
  label: string;
  onPress?: () => void;
  disabled?: boolean;
}

export function SocialButton({ icon, label, onPress, disabled }: SocialButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <View style={styles.icon}>{icon}</View>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.icon} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 52,
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    boxShadow: `0px 3px 0px ${colors.ink}`,
  },
  pressed: {
    backgroundColor: colors.surface,
    transform: [{ translateY: 2 }],
    boxShadow: `0px 1px 0px ${colors.ink}`,
  },
  disabled: {
    opacity: 0.5,
  },
  icon: {
    width: 24,
    alignItems: "center",
  },
  label: {
    flex: 1,
    textAlign: "center",
    fontFamily: fonts.extrabold,
    fontSize: 15,
    color: colors.text,
  },
});
