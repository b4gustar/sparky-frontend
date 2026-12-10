import { router } from "expo-router";
import { ReactNode, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { CourseBadge } from "@/components/CourseBadge";
import { Mascot } from "@/components/illustrations/Mascot";
import { Flame, SparkCoin } from "@/components/illustrations/Rewards";
import { NotebookGrid } from "@/components/NotebookGrid";
import { codeColors, colors, fonts, radius, sticker } from "@/constants/theme";
import { AVAILABLE_COURSES, CATALOG } from "@/data";
import { PAID_SPARK_CAP } from "@/data/plans";
import { tr, trPlural } from "@/i18n/ui";
import { formatNumber, formatSparks, SPARK_REWARDS } from "@/lib/sparks";

// Each slide's picture is a fixed artboard of stickers, scaled to the space the slide has left,
// so nothing is cut off on short screens (720×1280) and nothing floats apart on tall ones.
const ART_W = 320;
const ART_H = 300;

function Artboard({ children }: { children: ReactNode }) {
  const [box, setBox] = useState({ width: 0, height: 0 });
  const scale = box.width && box.height ? Math.min(box.width / ART_W, box.height / ART_H, 1.25) : 0;
  return (
    <View style={styles.art} onLayout={(e) => setBox({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
      {scale > 0 && <View style={[styles.board, { transform: [{ scale }] }]}>{children}</View>}
    </View>
  );
}

/** A small sticker on the page: white, ink outline, slightly turned. */
function Chip({ children, style, dark }: { children: ReactNode; style: ViewStyle; dark?: boolean }) {
  return <View style={[styles.chip, dark && styles.chipDark, style]}>{children}</View>;
}

/** A balance close to the monthly limit, for the deck-style card. */
const DEMO_BALANCE = Math.round((PAID_SPARK_CAP * 0.9) / 50) * 50;

/** Learning pays right away, like a game. */
function SparksArt() {
  return (
    <Artboard>
      <View style={styles.balance}>
        <Text style={styles.balanceLabel}>{tr("Баланс Спарков")}</Text>
        <Text style={styles.balanceValue}>{formatNumber(DEMO_BALANCE)}</Text>
        <Text style={styles.balanceHint}>{tr("из {cap} в этом месяце", { cap: formatNumber(PAID_SPARK_CAP) })}</Text>
        <View style={styles.balanceTrack}>
          <View style={[styles.balanceFill, { width: `${Math.round((DEMO_BALANCE / PAID_SPARK_CAP) * 100)}%` }]} />
        </View>
      </View>
      <View style={[styles.place, { top: -8, right: -10 }]}>
        <Mascot size={150} pose="coin" />
      </View>
      <Chip style={{ top: 22, left: 0, transform: [{ rotate: "-4deg" }] }}>
        <Text style={[styles.pill, { color: colors.success }]}>✓ {tr("Урок пройден")}</Text>
      </Chip>
      <Chip style={{ bottom: 6, left: 18, transform: [{ rotate: "3deg" }] }}>
        <SparkCoin size={20} />
        <Text style={[styles.pill, { color: colors.primaryDark }]}>+{formatSparks(SPARK_REWARDS.lesson)}</Text>
      </Chip>
      <Chip style={{ bottom: 42, right: 0, transform: [{ rotate: "-3deg" }] }}>
        <Flame size={22} />
        <Text style={[styles.pill, { color: colors.streak }]}>{tr("7 дней подряд")}</Text>
      </Chip>
    </Artboard>
  );
}

function MentorArt() {
  return (
    <Artboard>
      <View style={[styles.place, { top: 34, left: 40 }]}>
        <Mascot size={240} pose="laptop" />
      </View>
      <Chip dark style={{ top: 26, left: 0, transform: [{ rotate: "-4deg" }] }}>
        <Text style={[styles.code, { color: codeColors.func }]}>print(&quot;{tr("Привет!")}&quot;)</Text>
      </Chip>
      <Chip dark style={{ top: 0, right: 0, transform: [{ rotate: "3deg" }] }}>
        <Text style={[styles.code, { color: codeColors.builtin }]}>console.log(&quot;Hi!&quot;)</Text>
      </Chip>
      <Chip dark style={{ bottom: 30, right: 0, transform: [{ rotate: "-2deg" }] }}>
        <Text style={[styles.code, { color: codeColors.tag }]}>&lt;h1&gt;Сәлем!&lt;/h1&gt;</Text>
      </Chip>
    </Artboard>
  );
}

const COURSE_SPOTS = [
  { top: 10, left: 14, rotate: "-10deg" },
  { top: 0, right: 22, rotate: "8deg" },
  { top: 128, left: 0, rotate: "-4deg" },
  { top: 118, right: 0, rotate: "6deg" },
  { bottom: 6, left: 30, rotate: "6deg" },
  { bottom: 0, right: 34, rotate: "-8deg" },
] as const;

function CoursesArt() {
  return (
    <Artboard>
      <View style={[styles.place, { top: 40, left: 55 }]}>
        <Mascot size={210} pose="wave" />
      </View>
      {AVAILABLE_COURSES.slice(0, COURSE_SPOTS.length).map((course, i) => {
        const { rotate, ...place } = COURSE_SPOTS[i];
        return (
          <View key={course.id} style={[styles.place, styles.badge, place, { transform: [{ rotate }] }]}>
            <CourseBadge course={course} size={58} />
          </View>
        );
      })}
    </Artboard>
  );
}

// Built during render so tr() sees the chosen language.
const slides = () => {
  const cap = formatNumber(PAID_SPARK_CAP);
  const programs = trPlural(CATALOG.length, ["программа", "программы", "программ"]);
  return [
    {
      title: tr("Учёба интереснее,\nчем любые игры"),
      subtitle: tr("Проходи уроки, сдавай тесты и получай Спарки — до {cap} ₸ в месяц за свои успехи.", { cap }),
      Art: SparksArt,
    },
    {
      title: tr("Кот Sparky —\nтвой наставник"),
      subtitle: tr("Видеоуроки, конспекты, живые задачи и кот Sparky, который объяснит любой код."),
      Art: MentorArt,
    },
    {
      title: tr("Программирование,\nИИ и дизайн"),
      subtitle: tr("{n} {programs} для детей 8–16 лет: от Python и Roblox до нейросетей и 3D.", { n: CATALOG.length, programs }),
      Art: CoursesArt,
    },
  ];
};

/** Unbounded is wide: "Программирование," takes ~13.5 × the font size. Fit the longest word. */
const titleSize = (width: number) => Math.round(Math.min(28, Math.max(19, (width - 48) / 13.6)));

export default function OnboardingScreen() {
  const SLIDES = slides();
  const [page, setPage] = useState(0);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { width } = size;
  const scrollRef = useRef<ScrollView>(null);
  const isLast = page === SLIDES.length - 1;
  const fontSize = titleSize(width);
  const compact = size.height > 0 && size.height < 520;

  const goTo = (index: number) => {
    scrollRef.current?.scrollTo({ x: index * width, animated: true });
    setPage(index);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <NotebookGrid />
      <View style={styles.logo}>
        <Mascot size={40} pose="avatar" />
        <Text style={styles.wordmark}>sparky</Text>
      </View>

      <View
        style={styles.flex}
        onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      >
        {width > 0 && (
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
            scrollEventThrottle={16}
          >
            {SLIDES.map(({ title, subtitle, Art }) => (
              <View key={title} style={[styles.slide, size]}>
                <AppText variant="h1" style={{ fontSize, lineHeight: Math.round(fontSize * 1.22) }}>
                  {title}
                </AppText>
                <AppText variant={compact ? "body" : "bodyLg"} color={colors.textSecondary} style={styles.subtitle}>
                  {subtitle}
                </AppText>
                <Art />
              </View>
            ))}
          </ScrollView>
        )}
      </View>

      <View style={styles.dots}>
        {SLIDES.map((slide, i) => (
          <Pressable key={slide.title} onPress={() => goTo(i)} hitSlop={10} accessibilityLabel={tr("Слайд {n}", { n: i + 1 })}>
            <View style={[styles.dot, i === page && styles.dotActive]} />
          </Pressable>
        ))}
      </View>

      <View style={styles.actions}>
        <Button
          title={isLast ? tr("Начать") : tr("Далее")}
          icon="chevron-forward"
          onPress={() => (isLast ? router.push("/role") : goTo(page + 1))}
          testID="onboarding-next"
        />
        <Pressable onPress={() => router.push("/(auth)/sign-in")} style={styles.signIn} hitSlop={8}>
          <AppText color={colors.textSecondary}>
            {tr("Уже есть аккаунт?")}{" "}
            <AppText weight="extrabold" color={colors.primaryDark}>
              {tr("Войти")}
            </AppText>
          </AppText>
        </Pressable>
      </View>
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
  },
  logo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 6,
  },
  wordmark: {
    fontFamily: fonts.black,
    fontSize: 26,
    letterSpacing: -0.5,
    color: colors.ink,
  },
  slide: {
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  subtitle: {
    marginTop: 8,
  },
  art: {
    flex: 1,
    minHeight: 0,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  board: {
    width: ART_W,
    height: ART_H,
  },
  place: {
    position: "absolute",
  },
  badge: {
    borderRadius: 18,
    boxShadow: `0px 3px 0px ${colors.ink}`,
  },
  chip: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    ...sticker(3),
  },
  chipDark: {
    backgroundColor: codeColors.background,
  },
  code: {
    fontFamily: fonts.monoBold,
    fontSize: 13,
  },
  pill: {
    fontFamily: fonts.black,
    fontSize: 14,
  },
  balance: {
    position: "absolute",
    top: 82,
    left: 26,
    width: 226,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    padding: 18,
    gap: 2,
    transform: [{ rotate: "-4deg" }],
    ...sticker(5),
  },
  balanceLabel: {
    fontFamily: fonts.extrabold,
    fontSize: 13,
    color: colors.onPrimary,
  },
  balanceValue: {
    fontFamily: fonts.displayBold,
    fontSize: 38,
    lineHeight: 46,
    color: colors.onPrimary,
  },
  balanceHint: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.onPrimary,
  },
  balanceTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.ink,
    marginTop: 8,
    overflow: "hidden",
  },
  balanceFill: {
    height: "100%",
    backgroundColor: colors.ink,
  },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    marginVertical: 12,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: "#CDBDA8",
    backgroundColor: colors.paper,
  },
  dotActive: {
    width: 28,
    backgroundColor: colors.primary,
    borderColor: colors.ink,
  },
  actions: {
    paddingHorizontal: 24,
    paddingBottom: 12,
    gap: 14,
  },
  signIn: {
    alignSelf: "center",
    minHeight: 44,
    justifyContent: "center",
  },
});
