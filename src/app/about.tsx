import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { Mascot } from "@/components/illustrations/Mascot";
import { ScreenHeader } from "@/components/ScreenHeader";
import { colors, fonts, radius } from "@/constants/theme";
import { GRADUATE_STORIES, SCHOOL_FACTS, SCHOOL_PROMISE, SCHOOL_SLOGAN } from "@/data/school";
import { tr, trPlural } from "@/i18n/ui";

export default function AboutScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader title={tr("О Sparky")} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.logo}>
            <Mascot size={56} pose="avatar" />
            <Text style={styles.wordmark}>SPARKY</Text>
          </View>
          <AppText variant="h2" color={colors.white}>
            {tr(SCHOOL_SLOGAN)}
          </AppText>
          <AppText variant="bodyLg" weight="bold" color={colors.primary}>
            {tr(SCHOOL_PROMISE)}
          </AppText>
          <AppText variant="body" color="rgba(255,255,255,0.7)">
            {tr("Обучающее приложение для детей 8–16 лет: программирование, ИИ и дизайн — по методике нашей офлайн-школы в Астане.")}
          </AppText>
          <View style={styles.facts}>
            {SCHOOL_FACTS.map((fact) => (
              <View key={fact.label} style={styles.fact}>
                <Text style={styles.factValue}>{tr(fact.value)}</Text>
                <AppText variant="caption" color="rgba(255,255,255,0.65)">
                  {tr(fact.label)}
                </AppText>
              </View>
            ))}
          </View>
        </View>

        <AppText variant="h3">{tr("Истории выпускников")}</AppText>
        <AppText variant="body" color={colors.textSecondary}>
          {tr("Офлайн-школа — наш полигон: вот что делают дети, которые учились у нас.")}
        </AppText>
        {GRADUATE_STORIES.map((story) => (
          <View key={story.name} style={styles.story}>
            <Text style={styles.storyEmoji}>{story.emoji}</Text>
            <View style={styles.flex}>
              <AppText variant="caption" weight="extrabold" color={colors.primaryDark}>
                {tr(story.tag)}
              </AppText>
              <AppText variant="body" weight="extrabold">
                {tr(story.name)}
                {story.age ? `, ${story.age} ${trPlural(story.age, ["год", "года", "лет"])}` : ""}
              </AppText>
              <AppText variant="bodySm" color={colors.textSecondary}>
                {tr(story.text)}
              </AppText>
            </View>
          </View>
        ))}

        <AppText variant="caption" align="center">
          {tr("Sparky, Астана, Казахстан")}
        </AppText>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 14,
  },
  hero: {
    backgroundColor: colors.dark,
    borderRadius: radius.xxl,
    padding: 20,
    gap: 10,
  },
  logo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  wordmark: {
    fontFamily: fonts.black,
    fontSize: 16,
    letterSpacing: 3,
    color: colors.primary,
  },
  facts: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 6,
  },
  fact: {
    flexGrow: 1,
    flexBasis: 100,
    backgroundColor: colors.darkSoft,
    borderRadius: radius.lg,
    padding: 10,
    gap: 2,
  },
  factValue: {
    fontFamily: fonts.displayBold,
    fontSize: 17,
    color: colors.white,
  },
  story: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  storyEmoji: {
    fontSize: 30,
  },
});
