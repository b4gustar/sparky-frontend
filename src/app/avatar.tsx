import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { ArtImage } from "@/components/illustrations/Art";
import { ScreenHeader } from "@/components/ScreenHeader";
import { StepMeter } from "@/components/StepMeter";
import { colors, radius } from "@/constants/theme";
import { AvatarId, AVATARS, getAvatar } from "@/data/avatars";
import { FREE_AVATARS, useFullAccess } from "@/lib/access";
import { tr } from "@/i18n/ui";
import { useProfileStore } from "@/store/profileStore";

/** Avatar picker: the first step of the first launch (?first=1) and a profile setting. */
export default function AvatarScreen() {
  const { first } = useLocalSearchParams<{ first?: string }>();
  const isFirst = first === "1";
  const current = useProfileStore((s) => s.avatar);
  const setAvatar = useProfileStore((s) => s.setAvatar);
  const [selected, setSelected] = useState<AvatarId>(current ?? "sparky");
  const full = useFullAccess();
  const [lockHint, setLockHint] = useState(false);
  const avatar = getAvatar(selected);
  // Free trial: the first FREE_AVATARS cats (a cat chosen earlier stays available).
  const isLocked = (id: AvatarId, index: number) => !full && index >= FREE_AVATARS && id !== current;

  const save = () => {
    setAvatar(selected);
    if (isFirst) router.replace({ pathname: "/it-test", params: { first: "1" } });
    else if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/profile");
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      {isFirst ? (
        <View style={styles.firstHeader}>
          <StepMeter step={1} total={3} />
        </View>
      ) : (
        <ScreenHeader title={tr("Аватар")} fallback="/(tabs)/profile" />
      )}
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={[styles.preview, { backgroundColor: avatar.color }]}>
            <ArtImage id={avatar.art} size={150} style={styles.previewArt} />
          </View>
          <AppText variant="h2" align="center">
            {isFirst ? tr("Выбери своего кота") : tr(avatar.name)}
          </AppText>
          <AppText variant="body" align="center" color={colors.textSecondary}>
            {isFirst
              ? tr("Это {name}. Так тебя будут видеть в приложении, поменять можно в профиле.", { name: tr(avatar.name) })
              : tr("Так тебя видят в приложении")}
          </AppText>
        </View>
        <View style={styles.grid}>
          {AVATARS.map((a, index) => {
            const active = a.id === selected;
            const locked = isLocked(a.id, index);
            return (
              <Pressable
                key={a.id}
                onPress={() => (locked ? setLockHint(true) : (setSelected(a.id), setLockHint(false)))}
                style={[styles.cell, active && styles.cellActive]}
                accessibilityRole="radio"
                accessibilityState={{ selected: active, disabled: locked }}
                accessibilityLabel={locked ? tr("{name}, полный доступ", { name: tr(a.name) }) : tr(a.name)}
              >
                <View style={[styles.circle, { backgroundColor: a.color }, locked && styles.circleLocked]}>
                  <ArtImage id={a.art} size={70} style={styles.cellArt} />
                </View>
                {locked && (
                  <View style={styles.lock}>
                    <Ionicons name="lock-closed" size={12} color={colors.onPrimary} />
                  </View>
                )}
                <AppText variant="caption" weight="bold" color={active ? colors.primaryDark : colors.textSecondary}>
                  {tr(a.name)}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <View style={styles.actions}>
        {lockHint && (
          <Pressable onPress={() => router.push("/unlock")} style={styles.hint} accessibilityRole="button">
            <AppText variant="bodySm" weight="bold" color={colors.primaryDark} align="center">
              {tr("Бесплатно — первые {n} котов. Остальные откроются с полным доступом →", { n: FREE_AVATARS })}
            </AppText>
          </Pressable>
        )}
        <Button title={isFirst ? tr("Дальше") : tr("Сохранить")} icon={isFirst ? "chevron-forward" : undefined} onPress={save} testID="avatar-save" />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  firstHeader: {
    paddingTop: 16,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 20,
  },
  hero: {
    alignItems: "center",
    gap: 6,
    paddingTop: 12,
  },
  preview: {
    width: 150,
    height: 150,
    borderRadius: 75,
    overflow: "hidden",
    alignItems: "center",
    marginBottom: 10,
    borderWidth: 3,
    borderColor: colors.ink,
    boxShadow: `0px 5px 0px ${colors.ink}`,
  },
  previewArt: {
    marginTop: 10,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
  },
  cell: {
    width: 92,
    alignItems: "center",
    gap: 4,
    paddingVertical: 8,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: "transparent",
  },
  cellActive: {
    borderColor: colors.ink,
    backgroundColor: colors.primarySoft,
    boxShadow: `0px 3px 0px ${colors.ink}`,
  },
  circleLocked: {
    opacity: 0.45,
  },
  lock: {
    position: "absolute",
    top: 6,
    right: 12,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  hint: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: colors.primaryTint,
  },
  circle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: colors.ink,
  },
  cellArt: {
    marginTop: 5,
  },
  actions: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 8,
  },
});
