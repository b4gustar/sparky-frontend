import { StyleSheet, Text, View } from "react-native";

import { AppText } from "@/components/AppText";
import { colors, radius } from "@/constants/theme";
import { weekStart } from "@/data/challenges";
import { addDays, dayKey } from "@/lib/date";
import { useProgressStore, visibleStreak } from "@/store/progressStore";
import { tr, trPlural } from "@/i18n/ui";

// A function, not a constant: tr() must run during render (the language can change).
const weekdays = () => [tr("Пн"), tr("Вт"), tr("Ср"), tr("Чт"), tr("Пт"), tr("Сб"), tr("Вс")];
const WEEKS = 4;

/** Streak calendar (Spark_TZ 8.2): the last 4 weeks, days with lessons filled in. */
export function StreakCalendar() {
  const days = useProgressStore((s) => s.days);
  const freezes = useProgressStore((s) => s.streakFreezes);
  const streak = useProgressStore((s) => visibleStreak(s.streak, s.lastActiveDate, s.streakFreezes));
  const today = dayKey();
  const first = addDays(weekStart(today), -7 * (WEEKS - 1));
  const weeks = Array.from({ length: WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => addDays(first, w * 7 + d)),
  );

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <AppText weight="extrabold" style={styles.flex}>
          {tr("🔥 {n} {days} подряд", { n: streak, days: trPlural(streak, ["день", "дня", "дней"]) })}
        </AppText>
        <AppText variant="caption" weight="bold" color={colors.blue}>
          {tr("❄️ Заморозок: {n}", { n: freezes })}
        </AppText>
      </View>
      <View style={styles.row}>
        {weekdays().map((d) => (
          <AppText key={d} variant="caption" align="center" style={styles.cell}>
            {d}
          </AppText>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={week[0]} style={styles.row}>
          {week.map((date) => {
            const active = (days[date]?.xp ?? 0) > 0;
            const future = date > today;
            return (
              <View key={date} style={styles.cell}>
                <View
                  style={[
                    styles.day,
                    active && styles.dayActive,
                    date === today && styles.dayToday,
                    future && styles.dayFuture,
                  ]}
                >
                  {active ? (
                    <Text style={styles.flame}>🔥</Text>
                  ) : (
                    <AppText variant="caption" color={future ? colors.textMuted : colors.textSecondary}>
                      {Number(date.slice(8))}
                    </AppText>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      ))}
      <AppText variant="caption">{tr("Заморозка сама спасает серию, если пропустишь один день. Купить — в магазине.")}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 14,
    gap: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 2,
  },
  row: {
    flexDirection: "row",
  },
  cell: {
    flex: 1,
    alignItems: "center",
  },
  day: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  dayActive: {
    backgroundColor: colors.streakSoft,
  },
  dayToday: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  dayFuture: {
    backgroundColor: "transparent",
  },
  flame: {
    fontSize: 16,
  },
});
