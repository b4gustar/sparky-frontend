import { Ionicons } from "@expo/vector-icons";
import { Linking, Platform, Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/AppText";
import { colors, radius } from "@/constants/theme";
import { tr } from "@/i18n/ui";
import { APP_URL } from "@/lib/links";
import { Kit } from "@/types/learning";
import { useLessonText } from "@/lib/lessonText";

/** Where a ready project from public/kits/ is downloaded from (same site on the web, sparky.plus in the app). */
export function kitUrl(kit: Kit): string {
  const file = kit.file.replace(/^\/+/, "");
  return Platform.OS === "web" ? `/${file}` : `${APP_URL}/${file}`;
}

/**
 * «Скачать готовый проект»: a zip from sparky.plus/kits/… with the finished project and a README.
 * Opens in the browser, which saves the file; on the phone the link can be sent to a computer.
 */
export function KitButton({ kit }: { kit: Kit }) {
  const t = useLessonText();
  // Lesson kits come translated with the lesson; project kits (src/data/projects.ts) via the dictionary.
  const title = tr(kit.title);
  const open = () => {
    const url = kitUrl(kit);
    if (Platform.OS === "web") window.open(url, "_blank", "noopener");
    else Linking.openURL(url);
  };
  return (
    <Pressable
      onPress={open}
      accessibilityRole="link"
      accessibilityLabel={`${t.kitLabel}: ${title}`}
      style={({ pressed }) => [styles.kit, pressed && styles.pressed]}
    >
      <View style={styles.icon}>
        <Ionicons name="download" size={22} color={colors.onPrimary} />
      </View>
      <View style={styles.texts}>
        <AppText variant="caption" weight="extrabold" color={colors.blue}>
          {t.kitCaption}
        </AppText>
        <AppText variant="body" weight="bold" numberOfLines={2}>
          {title}
        </AppText>
      </View>
      <Ionicons name="open-outline" size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kit: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 64,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.ink,
    backgroundColor: colors.blueSoft,
    boxShadow: `0px 4px 0px ${colors.ink}`,
  },
  pressed: {
    transform: [{ translateY: 3 }],
    boxShadow: `0px 1px 0px ${colors.ink}`,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.ink,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  texts: {
    flex: 1,
    gap: 2,
  },
});
