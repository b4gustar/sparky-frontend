import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { Mascot } from "@/components/illustrations/Mascot";
import { colors, radius } from "@/constants/theme";
import { tr } from "@/i18n/ui";
import type { DemoEvent } from "@/lib/demo";

// В приложении (не в браузере) видео нет: демо-ссылки открываются в браузере телефона,
// а здесь — карточка с переходом к демо. Веб-версия — DemoVideo.web.tsx.

// `onEvent` is the web version's watch-through analytics; there's no video here, so it's unused.
export function DemoVideo({ onDone }: { onDone: () => void; onEvent?: (event: DemoEvent, meta?: Record<string, number>) => void }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.card}>
        <Mascot size={150} pose="wave" />
        <AppText variant="h2" align="center">
          {tr("Привет! Я Sparky")}
        </AppText>
        <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
          {tr("Видео про Sparky смотри в браузере, а сейчас — сразу к демо!")}
        </AppText>
        <Button title={tr("Поехали")} icon="rocket" iconPosition="right" onPress={onDone} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 440,
    alignItems: "center",
    gap: 14,
    padding: 24,
    borderRadius: radius.xxl,
    backgroundColor: colors.white,
  },
});
