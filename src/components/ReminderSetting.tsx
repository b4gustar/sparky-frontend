import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Switch, View } from "react-native";

import { colors, radius } from "@/constants/theme";
import { tr } from "@/i18n/ui";
import { getPermission, notificationsSupported, openSystemSettings } from "@/lib/localNotifications";
import { canShiftReminder, formatReminderTime, shiftReminderTime } from "@/lib/reminderPlan";
import { enableReminders } from "@/lib/reminders";
import { useReminderStore } from "@/store/reminderStore";

import { AppText } from "./AppText";
import { Button } from "./Button";

/** Profile → «Напоминания»: on/off and the time of the daily reminder. Hidden on the web. */
export function ReminderSetting() {
  const enabled = useReminderStore((s) => s.enabled);
  const hour = useReminderStore((s) => s.hour);
  const minute = useReminderStore((s) => s.minute);
  const setEnabled = useReminderStore((s) => s.setEnabled);
  const setTime = useReminderStore((s) => s.setTime);
  const [open, setOpen] = useState(false);
  const [blocked, setBlocked] = useState(false);

  if (!notificationsSupported) return null;

  const time = formatReminderTime(hour, minute);

  const toggle = async (on: boolean) => {
    if (!on) {
      setEnabled(false);
      return;
    }
    const result = await enableReminders();
    setBlocked(!result.on && !result.canAskAgain);
  };

  const expand = () => {
    setOpen((o) => !o);
    // Notifications may have been switched off in the system settings since.
    void getPermission().then((p) => setBlocked(!p.granted && !p.canAskAgain));
  };

  const shift = (steps: number) => {
    const next = shiftReminderTime(hour, minute, steps);
    setTime(next.hour, next.minute);
  };

  return (
    <View style={styles.divider}>
      <Pressable
        onPress={expand}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        testID="profile-reminders"
      >
        <View style={styles.icon}>
          <Ionicons name={enabled ? "notifications-outline" : "notifications-off-outline"} size={19} color={colors.ink} />
        </View>
        <View style={styles.flex}>
          <AppText weight="bold">{tr("Напоминания")}</AppText>
          <AppText variant="caption" numberOfLines={1}>
            {enabled ? tr("Каждый день в {time}", { time }) : tr("Выключены")}
          </AppText>
        </View>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={colors.textSecondary} />
      </Pressable>
      {open && (
        <View style={styles.panel}>
          <View style={styles.line}>
            <AppText weight="semibold" style={styles.flex}>
              {tr("Напоминать каждый день")}
            </AppText>
            <Switch
              value={enabled}
              onValueChange={(on) => void toggle(on)}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.white}
              accessibilityLabel={tr("Напоминать каждый день")}
              testID="reminders-switch"
            />
          </View>
          <View style={styles.line}>
            <AppText weight="semibold" style={styles.flex}>
              {tr("Время")}
            </AppText>
            <Pressable
              onPress={() => shift(-1)}
              disabled={!canShiftReminder(hour, minute, -1)}
              style={({ pressed }) => [styles.step, pressed && styles.pressed, !canShiftReminder(hour, minute, -1) && styles.off]}
              accessibilityRole="button"
              accessibilityLabel={tr("На 30 минут раньше")}
              hitSlop={4}
            >
              <Ionicons name="remove" size={20} color={colors.ink} />
            </Pressable>
            <AppText variant="h4" weight="black" style={styles.time} accessibilityLabel={tr("Время: {time}", { time })}>
              {time}
            </AppText>
            <Pressable
              onPress={() => shift(1)}
              disabled={!canShiftReminder(hour, minute, 1)}
              style={({ pressed }) => [styles.step, pressed && styles.pressed, !canShiftReminder(hour, minute, 1) && styles.off]}
              accessibilityRole="button"
              accessibilityLabel={tr("На 30 минут позже")}
              hitSlop={4}
            >
              <Ionicons name="add" size={20} color={colors.ink} />
            </Pressable>
          </View>
          <AppText variant="caption" color={colors.textSecondary}>
            {tr("Если сегодня ты уже позанимался, Sparky напомнит только завтра.")}
          </AppText>
          {blocked && (
            <View style={styles.blocked}>
              <AppText variant="bodySm" color={colors.textSecondary}>
                {tr("Уведомления для Sparky выключены в настройках телефона.")}
              </AppText>
              <Button title={tr("Открыть настройки")} size="sm" variant="outline" onPress={openSystemSettings} />
            </View>
          )}
        </View>
      )}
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
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  line: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 44,
  },
  step: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.ink,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  off: {
    opacity: 0.35,
  },
  time: {
    minWidth: 64,
    textAlign: "center",
  },
  blocked: {
    gap: 8,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.primaryTint,
  },
});
