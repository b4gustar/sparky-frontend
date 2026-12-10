import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { ScreenHeader } from "@/components/ScreenHeader";
import { colors } from "@/constants/theme";
import { tr } from "@/i18n/ui";
import { SUPPORT_EMAIL } from "@/lib/links";

// Публичные юридические страницы (/privacy, /terms): открываются без входа, нужны Google и магазинам.

export interface LegalSection {
  title: string;
  text: string[];
}

export function LegalPage({ title, updated, intro, sections }: { title: string; updated: string; intro: string; sections: LegalSection[] }) {
  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScreenHeader title={title} fallback="/" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <AppText variant="caption" color={colors.textSecondary}>
          {tr("Обновлено {date}", { date: updated })}
        </AppText>
        <AppText variant="bodyLg">{intro}</AppText>
        {sections.map((s) => (
          <View key={s.title} style={styles.section}>
            <AppText variant="h4" weight="extrabold">
              {s.title}
            </AppText>
            {s.text.map((p) => (
              <AppText key={p} variant="body" color={colors.textSecondary}>
                {p}
              </AppText>
            ))}
          </View>
        ))}
        {SUPPORT_EMAIL ? (
          <AppText variant="body" weight="bold">
            {tr("Вопросы и запросы на удаление данных: {email}", { email: SUPPORT_EMAIL })}
          </AppText>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: 20, paddingBottom: 48, gap: 14 },
  section: { gap: 6 },
});
