import { StyleSheet, View } from "react-native";

import { colors, radius } from "@/constants/theme";

import { AppText } from "./AppText";
import { tr } from "@/i18n/ui";

// A function, not a constant: tr() must run during render (the language can change).
const weekdays = () => [tr("Вс"), tr("Пн"), tr("Вт"), tr("Ср"), tr("Чт"), tr("Пт"), tr("Сб")];
const BAR_HEIGHT = 96;

interface WeekChartProps {
  /** Seven days, oldest first; `date` is "YYYY-MM-DD". */
  days: { date: string; value: number }[];
}

/** Seven bars for the weekly report; today is the last, darker one. */
export function WeekChart({ days }: WeekChartProps) {
  const max = Math.max(1, ...days.map((d) => d.value));
  return (
    <View style={styles.chart}>
      {days.map((day, i) => {
        const [y, m, d] = day.date.split("-").map(Number);
        const weekday = weekdays()[new Date(y, m - 1, d).getDay()];
        const today = i === days.length - 1;
        return (
          <View key={day.date} style={styles.column}>
            <AppText variant="caption" weight="bold" color={day.value > 0 ? colors.text : colors.textMuted}>
              {day.value}
            </AppText>
            <View style={styles.track}>
              <View
                style={[
                  styles.bar,
                  { height: Math.max(4, (day.value / max) * BAR_HEIGHT) },
                  day.value === 0 && styles.empty,
                  today && styles.today,
                ]}
              />
            </View>
            <AppText variant="caption" weight={today ? "extrabold" : "semibold"} color={today ? colors.text : colors.textSecondary}>
              {weekday}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  column: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  track: {
    height: BAR_HEIGHT,
    justifyContent: "flex-end",
    alignSelf: "stretch",
  },
  bar: {
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
  },
  empty: {
    backgroundColor: colors.border,
  },
  today: {
    backgroundColor: colors.dark,
  },
});
