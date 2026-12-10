import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { colors, radius } from "@/constants/theme";
import { tr } from "@/i18n/ui";

import { AppText } from "./AppText";

interface ScreenHeaderProps {
  title: string;
  /** Where to go when there is no screen to go back to (e.g. after opening a link directly). */
  fallback?: Href;
  icon?: "back" | "close";
  right?: ReactNode;
}

/** Round back sticker + centered title for stack screens. */
export function ScreenHeader({ title, fallback = "/(tabs)", icon = "back", right }: ScreenHeaderProps) {
  const leave = () => (router.canGoBack() ? router.back() : router.replace(fallback));
  return (
    <View style={styles.header}>
      <Pressable
        onPress={leave}
        hitSlop={6}
        style={({ pressed }) => [styles.back, pressed && styles.backPressed]}
        accessibilityRole="button"
        accessibilityLabel={icon === "close" ? tr("Закрыть") : tr("Назад")}
      >
        <Ionicons name={icon === "close" ? "close" : "chevron-back"} size={22} color={colors.ink} />
      </Pressable>
      <AppText variant="h3" style={styles.title} numberOfLines={1}>
        {title}
      </AppText>
      <View style={[styles.side, styles.right]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.ink,
    boxShadow: `0px 3px 0px ${colors.ink}`,
  },
  backPressed: {
    transform: [{ translateY: 2 }],
    boxShadow: `0px 1px 0px ${colors.ink}`,
  },
  side: {
    width: 44,
    height: 44,
    justifyContent: "center",
  },
  right: {
    alignItems: "flex-end",
  },
  title: {
    flex: 1,
    textAlign: "center",
  },
});
