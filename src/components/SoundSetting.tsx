import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Switch, View } from "react-native";

import { colors } from "@/constants/theme";
import { tr } from "@/i18n/ui";
import { playSound, type SoundName } from "@/lib/sound";
import { type SoundGroup, useProfileStore } from "@/store/profileStore";

import { AppText } from "./AppText";

const GROUPS: { id: SoundGroup; title: string; hint: string; sample: SoundName }[] = [
  { id: "buttons", title: "Кнопки", hint: "Нажатия и переключения", sample: "tap" },
  { id: "answers", title: "Ответы", hint: "Правильно и ошибка в заданиях", sample: "correct" },
  { id: "rewards", title: "Награды", hint: "Спарки, серия дней, новые уроки", sample: "coin" },
];

/** Profile → «Звуки»: all sounds, each group and vibration. Device settings, not synced. */
export function SoundSetting() {
  const soundOn = useProfileStore((s) => s.soundOn);
  const setSoundOn = useProfileStore((s) => s.setSoundOn);
  const muted = useProfileStore((s) => s.mutedSounds);
  const setGroup = useProfileStore((s) => s.setSoundGroup);
  const vibrationOn = useProfileStore((s) => s.vibrationOn);
  const setVibrationOn = useProfileStore((s) => s.setVibrationOn);
  const [open, setOpen] = useState(false);

  const subtitle = !soundOn ? tr("Выключены") : muted.length > 0 ? tr("Включены частично") : tr("Включены");

  return (
    <View style={styles.divider}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        testID="profile-sounds"
      >
        <View style={styles.icon}>
          <Ionicons name={soundOn ? "volume-high-outline" : "volume-mute-outline"} size={19} color={colors.ink} />
        </View>
        <View style={styles.flex}>
          <AppText weight="bold">{Platform.OS === "web" ? tr("Звуки") : tr("Звуки и вибрация")}</AppText>
          <AppText variant="caption" numberOfLines={1}>
            {subtitle}
          </AppText>
        </View>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={colors.textSecondary} />
      </Pressable>
      {open && (
        <View style={styles.panel}>
          <Line title={tr("Все звуки")} value={soundOn} onChange={setSoundOn} testID="sounds-all" />
          {GROUPS.map((g) => (
            <Line
              key={g.id}
              title={tr(g.title)}
              hint={tr(g.hint)}
              value={soundOn && !muted.includes(g.id)}
              disabled={!soundOn}
              onChange={(on) => {
                setGroup(g.id, on);
                if (on) playSound(g.sample);
              }}
            />
          ))}
          {Platform.OS !== "web" && (
            <Line title={tr("Вибрация")} hint={tr("Короткая вибрация на ответах")} value={vibrationOn} onChange={setVibrationOn} />
          )}
        </View>
      )}
    </View>
  );
}

function Line({
  title,
  hint,
  value,
  disabled,
  onChange,
  testID,
}: {
  title: string;
  hint?: string;
  value: boolean;
  disabled?: boolean;
  onChange: (on: boolean) => void;
  testID?: string;
}) {
  return (
    <View style={[styles.line, disabled && styles.off]}>
      <View style={styles.flex}>
        <AppText weight="semibold">{title}</AppText>
        {hint && (
          <AppText variant="caption" color={colors.textSecondary}>
            {hint}
          </AppText>
        )}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={colors.white}
        accessibilityLabel={title}
        testID={testID}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  divider: {
    borderTopWidth: 1.5,
    borderTopColor: colors.border,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  pressed: {
    backgroundColor: colors.surface,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.primarySoft,
    borderWidth: 1.5,
    borderColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  flex: {
    flex: 1,
  },
  panel: {
    gap: 6,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  line: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 44,
  },
  off: {
    opacity: 0.4,
  },
});
