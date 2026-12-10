import { StyleSheet, View } from "react-native";

import { tr } from "@/i18n/ui";
import { colors } from "@/constants/theme";

import { AppText } from "./AppText";

/** "Шаг 2 из 3" for the first-launch steps: a row of pills plus the words. */
export function StepMeter({ step, total }: { step: number; total: number }) {
  return (
    <View style={styles.wrap} accessibilityLabel={tr("Шаг {step} из {total}", { step, total })}>
      <View style={styles.pills}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={[styles.pill, i < step && styles.pillDone, i === step - 1 && styles.pillNow]} />
        ))}
      </View>
      <AppText variant="caption" color={colors.textSecondary}>
        {tr("Шаг {step} из {total}", { step, total })}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    gap: 6,
  },
  pills: {
    flexDirection: "row",
    gap: 6,
  },
  pill: {
    width: 22,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: "#CDBDA8",
    backgroundColor: colors.paper,
  },
  pillDone: {
    borderColor: colors.ink,
    backgroundColor: colors.primarySoft,
  },
  pillNow: {
    width: 34,
    backgroundColor: colors.primary,
  },
});
