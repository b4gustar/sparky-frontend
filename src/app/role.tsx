import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { ArtImage, ArtId } from "@/components/illustrations/Art";
import { NotebookGrid } from "@/components/NotebookGrid";
import { ScreenHeader } from "@/components/ScreenHeader";
import { colors, radius, sticker } from "@/constants/theme";
import { SUBSCRIPTIONS_ENABLED } from "@/data/plans";
import { tr } from "@/i18n/ui";

function RoleCard({
  art,
  title,
  text,
  onPress,
  testID,
}: {
  art: ArtId;
  title: string;
  text: string;
  onPress: () => void;
  testID: string;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]} accessibilityRole="button" testID={testID}>
      <ArtImage id={art} size={112} />
      <View style={styles.flex}>
        <AppText variant="h3">{title}</AppText>
        <AppText variant="bodySm" color={colors.textSecondary}>
          {text}
        </AppText>
      </View>
      <View style={styles.go}>
        <Ionicons name="chevron-forward" size={20} color={colors.ink} />
      </View>
    </Pressable>
  );
}

/** After onboarding: a student creates an account, a parent leaves a request for a plan. */
export default function RoleScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <NotebookGrid />
      <ScreenHeader title="" fallback="/onboarding" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <AppText variant="h1">{tr("Кто ты?")}</AppText>
        <AppText variant="bodyLg" color={colors.textSecondary}>
          {tr("Sparky для ребят 8–16 лет. Родители получают прогресс и одобряют вывод Спарков в Telegram.")}
        </AppText>
        <RoleCard
          art="role-student"
          title={tr("Я ученик")}
          text={tr("Учиться, проходить тесты и получать Спарки")}
          onPress={() => router.push("/(auth)/sign-up")}
          testID="role-student"
        />
        <RoleCard
          art="role-parent"
          title={tr("Я родитель")}
          text={
            SUBSCRIPTIONS_ENABLED
              ? tr("Узнать о тарифах и оставить заявку — менеджер Sparky откроет доступ")
              : tr("Создайте аккаунт ребёнку, а в его профиле подключите Telegram — туда придут отчёты")
          }
          onPress={() => router.push(SUBSCRIPTIONS_ENABLED ? "/request" : "/(auth)/sign-up")}
          testID="role-parent"
        />
        <View style={styles.spacer} />
        <Pressable onPress={() => router.push("/(auth)/sign-in")} style={styles.signIn} hitSlop={8} accessibilityRole="link">
          <AppText color={colors.textSecondary}>
            {tr("Уже есть аккаунт?")}{" "}
            <AppText weight="extrabold" color={colors.primaryDark}>
              {tr("Войти")}
            </AppText>
          </AppText>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  flex: {
    flex: 1,
    gap: 4,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 16,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    paddingVertical: 12,
    paddingLeft: 8,
    paddingRight: 14,
    ...sticker(5),
  },
  pressed: {
    backgroundColor: colors.primaryTint,
    transform: [{ translateY: 3 }],
    boxShadow: `0px 2px 0px ${colors.ink}`,
  },
  go: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.ink,
  },
  spacer: {
    flex: 1,
  },
  signIn: {
    alignSelf: "center",
    minHeight: 44,
    justifyContent: "center",
  },
});
