import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { formatUiDate, tr } from "@/i18n/ui";
import { AppText } from "@/components/AppText";
import { Mascot } from "@/components/illustrations/Mascot";
import { ShowParentButton } from "@/components/Gamification";
import { ScreenHeader } from "@/components/ScreenHeader";
import { colors, fonts, radius } from "@/constants/theme";
import { displayName, useAppAuth } from "@/lib/auth";
import { useBlocks } from "@/lib/plan";

// Сертификат за блок плана. Фон нарисован один раз (Codex, art/certificate/), текст — поверх:
// имя, блок, что ребёнок сделал, дата. Открывается, когда пройдены все уроки и сдан тест.

const RATIO = 1536 / 1024;

export default function CertificateScreen() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  const { user } = useAppAuth();
  const block = useBlocks().find((b) => b.block.courseId === courseId);
  if (!block) return null;
  const date = block.certifiedAt ? formatUiDate(block.certifiedAt, { year: true }) : "";

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScreenHeader title={`${tr("Блок {n}", { n: block.index + 1 })}: ${block.name}`} fallback="/plan" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.frame, !block.certified && styles.locked]} accessible accessibilityLabel={block.certified ? tr("Сертификат: {name}", { name: block.name }) : tr("Сертификат пока закрыт")}>
          <Image source={require("../../../assets/images/certificate.jpg")} style={styles.image} resizeMode="cover" accessibilityIgnoresInvertColors />
          <View style={styles.text}>
            <Text style={styles.kicker}>{tr("СЕРТИФИКАТ SPARKY")}</Text>
            <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit>
              {block.certified ? displayName(user) : tr("Твоё имя")}
            </Text>
            <Text style={styles.line}>{tr("прошёл(ла) блок")}</Text>
            <Text style={styles.course} numberOfLines={1} adjustsFontSizeToFit>
              «{block.name}»
            </Text>
            <Text style={styles.small} numberOfLines={2}>
              {tr(block.block.outcome)}
            </Text>
            <Text style={styles.date}>{date || tr("дата появится после теста")}</Text>
          </View>
          {!block.certified && (
            <View style={styles.lock}>
              <Ionicons name="lock-closed" size={30} color={colors.white} />
            </View>
          )}
        </View>

        {block.certified ? (
          <>
            <Mascot size={120} pose="diploma" style={styles.cat} />
            <AppText variant="h3" align="center">
              {tr("Ты молодец!")}
            </AppText>
            <AppText variant="body" align="center" color={colors.textSecondary}>
              {tr("Сделай скриншот или покажи сертификат родителям — им придёт сообщение в Telegram.")}
            </AppText>
            <ShowParentButton title={tr("Сертификат: {name}", { name: block.name })} emoji="🎓" />
          </>
        ) : (
          <View style={styles.todo}>
            <AppText variant="h4" weight="extrabold">
              {tr("Как получить сертификат")}
            </AppText>
            <AppText variant="body" color={colors.textSecondary}>
              {tr("Пройди все уроки блока «{name}» и сдай тест по теме на 70% и выше. Сейчас пройдено {done} из {total} шагов.", { name: block.name, done: block.done, total: block.total })}
            </AppText>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: 16, gap: 14, paddingBottom: 40 },
  frame: { width: "100%", aspectRatio: RATIO, borderRadius: radius.lg, overflow: "hidden" },
  locked: { opacity: 0.55 },
  image: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" },
  // Текст — в свободной части шаблона (кот справа внизу, печать слева внизу)
  text: { position: "absolute", left: "9%", right: "33%", top: "13%", bottom: "26%", justifyContent: "center", gap: 2 },
  kicker: { fontFamily: fonts.extrabold, fontSize: 10, letterSpacing: 1.5, color: colors.primaryDark },
  name: { fontFamily: fonts.black, fontSize: 26, color: colors.text },
  line: { fontFamily: fonts.semibold, fontSize: 11, color: colors.textSecondary },
  course: { fontFamily: fonts.extrabold, fontSize: 18, color: colors.primaryDeep },
  small: { fontFamily: fonts.semibold, fontSize: 10, color: colors.textSecondary, marginTop: 2 },
  date: { fontFamily: fonts.bold, fontSize: 10, color: colors.text, marginTop: 6 },
  lock: { position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" },
  todo: { gap: 8, padding: 16, borderRadius: radius.xl, backgroundColor: colors.primaryTint },
  cat: {
    alignSelf: "center",
  },
});
