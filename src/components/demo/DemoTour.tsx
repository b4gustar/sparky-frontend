import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { BounceIn, FadeIn, FadeInDown, FadeInUp, FadeOut, ZoomIn } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { Mascot } from "@/components/illustrations/Mascot";
import { Flame, SparkCoin, TreasureChest } from "@/components/illustrations/Rewards";
import { codeColors, colors, fonts, lipOf } from "@/constants/theme";
import { tr, trPlural } from "@/i18n/ui";
import { checkDemo, DEMO_ERRORS, type DemoError, type DemoEvent, formatLeft, trackDemo } from "@/lib/demo";
import { startDemoGuest } from "@/lib/demoGuest";
import { playSound } from "@/lib/sound";

import { CoinFountain, Confetti } from "./Celebrations";
import { DemoBackdrop, type DemoGradient } from "./DemoBackdrop";
import { DemoPromo, OfferCard, RaffleCard } from "./DemoPromo";
import { DemoVideo } from "./DemoVideo";

// Демо Sparky по ссылке из админки: минутное видео, акция (таймер 5 ч и розыгрыш, DemoPromo.tsx),
// потом заскриптованный тур по шагам —
// урок, Спарки, кот-наставник, проекты, вывод денег. Тур — «понарошку» и только на этом экране;
// в конце «Открыть приложение» пускает в само приложение демо-аккаунтом до конца времени
// (src/lib/demoGuest.ts, src/components/demo/DemoGuard.tsx) — без регистрации.

const STEPS: readonly { id: string; gradient: DemoGradient }[] = [
  { id: "welcome", gradient: ["#FF8A00", "#FF5E8A", "#8B5CF6"] },
  { id: "theory", gradient: ["#6C5CFF", "#4D88FF", "#00B8F0"] },
  { id: "quiz", gradient: ["#00B89C", "#21C16B", "#4D88FF"] },
  { id: "fill", gradient: ["#4D88FF", "#8B5CF6", "#FF5E8A"] },
  { id: "done", gradient: ["#FFB800", "#FF8A00", "#FF5E8A"] },
  { id: "mentor", gradient: ["#FF5E8A", "#8B5CF6", "#4D88FF"] },
  { id: "projects", gradient: ["#00B8F0", "#4D88FF", "#6C5CFF"] },
  { id: "earn", gradient: ["#21C16B", "#00B89C", "#4D88FF"] },
  { id: "withdraw", gradient: ["#FF8A00", "#FFB800", "#21C16B"] },
  { id: "finale", gradient: ["#8B5CF6", "#FF5E8A", "#FF8A00"] },
];

const MONTH_CAP = 4000;
// Withdrawals start at 5 000 (MIN_WITHDRAWAL), so the tour skips two months of study.
const MONTHS = 2;
const MONTHS_BALANCE = 7700;
const WITHDRAW_OPTIONS = [5000, 6000, 7000];

/** "3 000" with non-breaking spaces, so a sum never breaks across lines. */
const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");

interface StepProps {
  next: () => void;
  earn: (amount: number, label: string, big?: boolean) => void;
  setBalance: (value: number) => void;
  balance: number;
  celebrate: () => void;
}

// ---------- hooks ----------

/** Text that types itself, `speed` ms a character, once `active`. */
function useTyping(text: string, speed: number, active = true) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setCount((c) => (c >= text.length ? c : c + 1)), speed);
    return () => clearInterval(id);
  }, [text, speed, active]);
  return text.slice(0, count);
}

/** The latest value of a callback for timers started once (the tour re-renders every second). */
function useLatest<T>(value: T) {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  }, [value]);
  return ref;
}

/** A number that runs up (or down) to `target`. */
function useCountUp(target: number, duration = 800) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current;
    if (start === target) return;
    const began = Date.now();
    let raf = 0;
    const tick = () => {
      const p = Math.min(1, (Date.now() - began) / duration);
      const value = Math.round(start + (target - start) * (1 - Math.pow(1 - p, 3)));
      from.current = value;
      setShown(value);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return shown;
}

function useNow(interval = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(id);
  }, [interval]);
  return now;
}

// ---------- small pieces ----------

function Card({ children, style }: { children: React.ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

function Chip({ text, color = colors.primaryDark, bg = colors.primarySoft }: { text: string; color?: string; bg?: string }) {
  return (
    <View style={[styles.chip, { backgroundColor: bg }]}>
      <AppText variant="caption" weight="black" color={color}>
        {text}
      </AppText>
    </View>
  );
}

const BUILTINS = new Set(["print", "input", "int", "len", "import", "random", "randint"]);

/** One line of Python with simple colors. */
function CodeLine({ line }: { line: string }) {
  const parts = line.split(/("[^"]*"?|\b\w+\b)/).filter(Boolean);
  return (
    <Text style={styles.codeText}>
      {parts.map((part, i) => {
        const color = part.startsWith('"') ? codeColors.string : BUILTINS.has(part) ? codeColors.builtin : /^\d+$/.test(part) ? codeColors.number : codeColors.plain;
        return (
          <Text key={i} style={{ color }}>
            {part}
          </Text>
        );
      })}
    </Text>
  );
}

function Editor({ code, cursor = false, title = "main.py" }: { code: string; cursor?: boolean; title?: string }) {
  return (
    <View style={styles.editor}>
      <View style={styles.editorBar}>
        <View style={[styles.dot, { backgroundColor: "#FF5F57" }]} />
        <View style={[styles.dot, { backgroundColor: "#FEBC2E" }]} />
        <View style={[styles.dot, { backgroundColor: "#28C840" }]} />
        <Text style={styles.editorTitle}>{title}</Text>
      </View>
      <View style={styles.editorBody}>
        {code.split("\n").map((line, i, all) => (
          <View key={i} style={styles.codeRow}>
            <Text style={styles.lineNo}>{i + 1}</Text>
            <CodeLine line={line} />
            {cursor && i === all.length - 1 && <View style={styles.cursor} />}
          </View>
        ))}
      </View>
    </View>
  );
}

function Option({ label, state, onPress, mono = false, check = true }: { label: string; state: "idle" | "right" | "wrong" | "off"; onPress: () => void; mono?: boolean; check?: boolean }) {
  const fill = state === "right" ? colors.success : state === "wrong" ? colors.error : colors.white;
  const ink = state === "right" || state === "wrong" ? colors.white : colors.text;
  return (
    <Pressable onPress={onPress} disabled={state === "off"} accessibilityRole="button" style={({ pressed }) => [styles.option, { backgroundColor: fill, boxShadow: `0px ${pressed ? 1 : 5}px 0px ${lipOf(fill)}`, transform: [{ translateY: pressed ? 4 : 0 }] }, state === "off" && styles.faded]}>
      <Text style={[styles.optionText, { color: ink }, mono && { fontFamily: fonts.monoBold }]}>{label}</Text>
      {state === "right" && check && <Ionicons name="checkmark-circle" size={22} color={colors.white} />}
    </Pressable>
  );
}

function SparkyBubble({ text, pose = "happy" }: { text: string; pose?: "happy" | "think" | "wink" | "support" | "cheer" }) {
  return (
    <Animated.View entering={FadeInUp.springify().damping(14)} style={styles.bubbleRow}>
      <Mascot size={64} pose={pose} />
      <View style={styles.bubble}>
        <AppText variant="body" weight="semibold">
          {text}
        </AppText>
      </View>
    </Animated.View>
  );
}

// ---------- steps ----------

function Welcome({ next }: StepProps) {
  return (
    <View style={styles.stepCenter}>
      <Animated.View entering={ZoomIn.springify().damping(9)}>
        <Mascot size={200} pose="wave" />
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(250).springify().damping(14)}>
        <Card style={styles.center}>
          <AppText variant="h1" align="center">
            {tr("Привет! Я Sparky 🐾")}
          </AppText>
          <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
            {tr("Я кот-наставник. За пару минут покажу, как здесь учатся программировать, создают игры и получают Спарки.")}
          </AppText>
          <Button title={tr("Поехали!")} icon="rocket" iconPosition="right" onPress={() => (playSound("pop"), next())} />
        </Card>
      </Animated.View>
    </View>
  );
}

function Theory({ next }: StepProps) {
  const greeting = tr("Привет, мир!");
  const hello = `print("${greeting}")`;
  const typed = useTyping(hello, 70);
  const done = typed.length === hello.length;
  return (
    <Animated.View entering={FadeInDown.springify().damping(14)}>
      <Card>
        <View style={styles.rowBetween}>
          <Chip text={tr("УРОК 1 · PYTHON")} />
          <Mascot size={58} pose="laptop" />
        </View>
        <AppText variant="h2">{tr("Твоя первая программа")}</AppText>
        <AppText variant="bodyLg" color={colors.textSecondary}>
          {tr("Команда print выводит текст на экран. Смотри, как это работает:")}
        </AppText>
        <Editor code={typed} cursor={!done} />
        {done && (
          <Animated.View entering={FadeInDown.springify()} style={styles.output}>
            <Ionicons name="play" size={14} color="#C3E88D" />
            <Text style={[styles.codeText, { color: "#C3E88D" }]}>{greeting}</Text>
          </Animated.View>
        )}
        <Button title={tr("Понятно!")} icon="arrow-forward" iconPosition="right" disabled={!done} onPress={() => (playSound("pop"), next())} />
      </Card>
    </Animated.View>
  );
}

function Quiz({ next, earn }: StepProps) {
  const phrase = tr("Я программист!");
  const options = [phrase, "print", tr("Ошибка")];
  const [wrong, setWrong] = useState<number | null>(null);
  const [solved, setSolved] = useState(false);
  const choose = (i: number) => {
    if (solved) return;
    if (i === 0) {
      setSolved(true);
      setWrong(null);
      playSound("correct");
      earn(60, tr("Урок пройден"), true);
    } else {
      setWrong(i);
      playSound("wrong");
    }
  };
  return (
    <Animated.View entering={FadeInDown.springify().damping(14)} style={styles.gap}>
      <Card>
        <Chip text={tr("ЗАДАНИЕ")} color="#1F7A4A" bg={colors.greenSoft} />
        <AppText variant="h2">{tr("Что выведет программа?")}</AppText>
        <Editor code={`print("${phrase}")`} />
        <View style={styles.gapSm}>
          {options.map((o, i) => (
            <Option key={o} label={o} onPress={() => choose(i)} state={solved ? (i === 0 ? "right" : "off") : wrong === i ? "wrong" : "idle"} />
          ))}
        </View>
        {solved && <Button title={tr("Дальше")} icon="arrow-forward" iconPosition="right" onPress={next} />}
      </Card>
      {wrong !== null && !solved && <SparkyBubble key={wrong} pose="think" text={tr("Почти! print выводит то, что стоит в кавычках 😉")} />}
      {solved && <SparkyBubble pose="cheer" text={tr("Точно! Ты только что прочитал код, как настоящий программист 🔥")} />}
    </Animated.View>
  );
}

function Fill({ next, earn }: StepProps) {
  const options = ["print", "input", "len"];
  const [pick, setPick] = useState<string | null>(null);
  const solved = pick === "print";
  const choose = (o: string) => {
    if (solved) return;
    setPick(o);
    if (o === "print") {
      playSound("correct");
      earn(20, tr("Бонус за точность"));
    } else {
      playSound("wrong");
    }
  };
  return (
    <Animated.View entering={FadeInDown.springify().damping(14)} style={styles.gap}>
      <Card>
        <Chip text={tr("БОНУС +20")} />
        <AppText variant="h2">{tr("Вставь команду, чтобы Sparky поздоровался")}</AppText>
        <Editor code={`${solved ? "print" : "___"}("${tr("Привет, Sparky!")}")`} />
        <View style={styles.optionsRow}>
          {options.map((o) => (
            <View key={o} style={styles.flex}>
              <Option label={o} mono onPress={() => choose(o)} state={solved ? (o === "print" ? "right" : "off") : pick === o ? "wrong" : "idle"} />
            </View>
          ))}
        </View>
        {solved && (
          <Animated.View entering={FadeInDown.springify()} style={styles.output}>
            <Ionicons name="play" size={14} color="#C3E88D" />
            <Text style={[styles.codeText, { color: "#C3E88D" }]}>{tr("Привет, Sparky!")}</Text>
          </Animated.View>
        )}
        {solved && <Button title={tr("Завершить урок")} icon="trophy" iconPosition="right" onPress={next} />}
      </Card>
      {pick && !solved && <SparkyBubble key={pick} pose="support" text={tr("Не то! Нам нужна команда, которая выводит текст 🙂")} />}
    </Animated.View>
  );
}

function LessonDone({ next, celebrate }: StepProps) {
  const party = useLatest(celebrate);
  useEffect(() => {
    // One volley when the screen appears.
    const id = setTimeout(() => party.current(), 200);
    return () => clearTimeout(id);
  }, [party]);
  return (
    <View style={styles.stepCenter}>
      <Animated.View entering={BounceIn.duration(900)}>
        <TreasureChest size={150} open />
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(300).springify().damping(14)}>
        <Card style={styles.center}>
          <AppText variant="h1" align="center">
            {tr("Урок пройден! 🎉")}
          </AppText>
          <View style={styles.statsRow}>
            <View style={[styles.stat, { backgroundColor: colors.primarySoft }]}>
              <SparkCoin size={30} />
              <AppText variant="h3">+80</AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {trPlural(80, ["Спарк", "Спарка", "Спарков"])}
              </AppText>
            </View>
            <View style={[styles.stat, { backgroundColor: colors.blueSoft }]}>
              <Ionicons name="flash" size={28} color={colors.blue} />
              <AppText variant="h3">+10</AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {tr("опыта")}
              </AppText>
            </View>
            <View style={[styles.stat, { backgroundColor: colors.streakSoft }]}>
              <Flame size={30} />
              <AppText variant="h3">1</AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {trPlural(1, ["день подряд", "дня подряд", "дней подряд"])}
              </AppText>
            </View>
          </View>
          <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
            {tr("Каждый урок — Спарки на твой счёт.")} {tr("1 Спарк = 1 ₸!").replace(/ /g, "\u00A0")}
          </AppText>
          <Button title={tr("Спросить кота-наставника")} icon="chatbubbles" iconPosition="right" onPress={next} />
        </Card>
      </Animated.View>
    </View>
  );
}

function Mentor({ next }: StepProps) {
  const ANSWER_1 = tr("Легко! Начнём с игры «Угадай число» на Python: компьютер загадывает число, а ты угадываешь 👇");
  const GAME = `import random\nsecret = random.randint(1, 10)\nguess = int(input("${tr("Твоё число: ")}"))\nprint("${tr("Угадал!")}" if guess == secret else "${tr("Ещё раз!")}")`;
  const ANSWER_2 = tr("Конечно! HTML и CSS — и твой сайт готов. А ещё Telegram-боты, приложения и картинки с ИИ 🤖✨");
  // 0 — the question appears, 1 — Sparky types, 2 — answer, 3 — chip, 4 — 2nd question, 5 — types, 6 — answer.
  const [phase, setPhase] = useState(0);
  const answer1 = useTyping(ANSWER_1, 28, phase >= 2);
  const answer2 = useTyping(ANSWER_2, 28, phase >= 6);
  const first = answer1.length === ANSWER_1.length;
  const second = answer2.length === ANSWER_2.length;
  const scroll = useRef<ScrollView>(null);

  useEffect(() => {
    const delays: Record<number, number> = { 0: 900, 1: 1300, 4: 700, 5: 1200 };
    const wait = delays[phase];
    if (wait === undefined) return;
    const id = setTimeout(() => setPhase((p) => p + 1), wait);
    return () => clearTimeout(id);
  }, [phase]);

  useEffect(() => {
    if (phase === 2 && first) {
      const id = setTimeout(() => setPhase(3), 500);
      return () => clearTimeout(id);
    }
  }, [phase, first]);

  return (
    <Animated.View entering={FadeInDown.springify().damping(14)}>
      <Card style={styles.chatCard}>
        <View style={styles.chatHead}>
          <Mascot size={46} pose="avatar" />
          <View style={styles.flex}>
            <AppText variant="h4" weight="black">
              Sparky
            </AppText>
            <AppText variant="caption" color={colors.success} weight="bold">
              {tr("● ИИ-наставник · онлайн 24/7")}
            </AppText>
          </View>
        </View>
        <ScrollView ref={scroll} style={styles.chat} contentContainerStyle={styles.chatList} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
          <Animated.View entering={FadeInUp} style={[styles.msg, styles.msgKid]}>
            <AppText variant="body" weight="semibold">
              {tr("Sparky, как сделать свою игру? 🎮")}
            </AppText>
          </Animated.View>
          {phase === 1 && <Typing />}
          {phase >= 2 && (
            <View style={[styles.msg, styles.msgBot]}>
              <AppText variant="body">{answer1}</AppText>
            </View>
          )}
          {phase >= 3 && (
            <Animated.View entering={FadeIn.duration(400)}>
              <Editor code={GAME} title="game.py" />
            </Animated.View>
          )}
          {phase >= 4 && (
            <Animated.View entering={FadeInUp} style={[styles.msg, styles.msgKid]}>
              <AppText variant="body" weight="semibold">
                {tr("А сайт я смогу сделать?")}
              </AppText>
            </Animated.View>
          )}
          {phase === 5 && <Typing />}
          {phase >= 6 && (
            <View style={[styles.msg, styles.msgBot]}>
              <AppText variant="body">{answer2}</AppText>
            </View>
          )}
        </ScrollView>
        {phase === 3 && (
          <Pressable onPress={() => (playSound("tap"), setPhase(4))} style={styles.quickReply} accessibilityRole="button">
            <AppText variant="body" weight="extrabold" color={colors.primaryDark}>
              {tr("А сайт я смогу сделать?")}
            </AppText>
            <Ionicons name="send" size={16} color={colors.primaryDark} />
          </Pressable>
        )}
        {second && <Button title={tr("Что я смогу создать?")} icon="sparkles" iconPosition="right" onPress={next} />}
      </Card>
    </Animated.View>
  );
}

function Typing() {
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} style={[styles.msg, styles.msgBot, styles.typing]}>
      <AppText variant="body" color={colors.textMuted} weight="black">
        {tr("Sparky печатает…")}
      </AppText>
    </Animated.View>
  );
}

// Built during render so tr() sees the current language.
const projectList = () => [
  { emoji: "🎮", title: tr("Игры"), text: tr("«Угадай число», змейка и платформер на Python") },
  { emoji: "🌐", title: tr("Сайты"), text: tr("Свой сайт на HTML и CSS — покажешь друзьям") },
  { emoji: "🤖", title: tr("Telegram-боты"), text: tr("Бот, который отвечает и помогает с задачами") },
  { emoji: "📱", title: tr("Приложения"), text: tr("Свои приложения и игры для телефона") },
  { emoji: "🎨", title: tr("ИИ-творчество"), text: tr("Картинки и истории вместе с нейросетями") },
  { emoji: "🧠", title: tr("Свой ИИ"), text: tr("Нейросеть, которая узнаёт картинки") },
];

function Projects({ next }: StepProps) {
  const PROJECTS = projectList();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <Animated.View entering={FadeInDown.springify().damping(14)} style={styles.gap}>
      <Card style={styles.center}>
        <AppText variant="h1" align="center">
          {tr("Что ты создашь")}
        </AppText>
        <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
          {tr("21 программа: программирование, ИИ и дизайн. Нажми на карточку!")}
        </AppText>
      </Card>
      <View style={styles.grid}>
        {PROJECTS.map((p, i) => (
          <Animated.View key={p.title} entering={FadeInDown.delay(120 + i * 110).springify().damping(12)} style={styles.tileWrap}>
            <Pressable
              onPress={() => (playSound("pop"), setOpen(i))}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.tile,
                open === i && styles.tileOpen,
                { transform: [{ perspective: 700 }, { rotateX: pressed ? "0deg" : "10deg" }, { rotateY: pressed ? "0deg" : i % 2 ? "-10deg" : "10deg" }, { scale: open === i ? 1.04 : 1 }] },
              ]}
            >
              <Text style={styles.tileEmoji}>{p.emoji}</Text>
              <AppText variant="h4" weight="black" align="center">
                {p.title}
              </AppText>
            </Pressable>
          </Animated.View>
        ))}
      </View>
      {open !== null && (
        <Animated.View key={open} entering={ZoomIn.springify().damping(13)}>
          <Card style={styles.center}>
            <Text style={styles.tileEmojiBig}>{PROJECTS[open].emoji}</Text>
            <AppText variant="bodyLg" weight="bold" align="center">
              {PROJECTS[open].text}
            </AppText>
          </Card>
        </Animated.View>
      )}
      <Button title={tr("А как получать больше Спарков?")} icon="arrow-forward" iconPosition="right" onPress={next} />
    </Animated.View>
  );
}

// Built when used so tr() sees the current language.
const rewardList = () => [
  { icon: "🎯", label: tr("Цель дня"), amount: 40 },
  { icon: "🏆", label: tr("Тест по теме"), amount: 200 },
  { icon: "⚡", label: tr("Челлендж недели"), amount: 100 },
  { icon: "🚀", label: tr("Свой проект"), amount: 600 },
];
const REWARD_COUNT = 4;

function EarnMore({ next, earn, setBalance, balance, celebrate }: StepProps) {
  const [shown, setShown] = useState(0);
  const [month, setMonth] = useState(false);
  const earnRef = useLatest(earn);

  useEffect(() => {
    if (shown >= REWARD_COUNT) return;
    const id = setTimeout(() => {
      const r = rewardList()[shown];
      earnRef.current(r.amount, r.label);
      setShown((n) => n + 1);
    }, 900);
    return () => clearTimeout(id);
  }, [shown, earnRef]);

  const fastForward = () => {
    setMonth(true);
    setBalance(MONTHS_BALANCE);
    playSound("complete");
    celebrate();
  };
  const cap = month ? MONTH_CAP * MONTHS : MONTH_CAP;
  const fill = Math.min(1, balance / cap);

  return (
    <Animated.View entering={FadeInDown.springify().damping(14)} style={styles.gap}>
      <Card>
        <AppText variant="h2">{tr("Спарки за всё, что делаешь")}</AppText>
        {rewardList().slice(0, shown).map((r) => (
          <Animated.View key={r.label} entering={ZoomIn.springify().damping(12)} style={styles.rewardRow}>
            <Text style={styles.rewardIcon}>{r.icon}</Text>
            <AppText variant="bodyLg" weight="bold" style={styles.flex}>
              {r.label}
            </AppText>
            <View style={styles.rewardAmount}>
              <SparkCoin size={20} />
              <AppText variant="h4" weight="black" color={colors.primaryDark}>
                +{r.amount}
              </AppText>
            </View>
          </Animated.View>
        ))}
        <View style={styles.monthBox}>
          <View style={styles.rowBetween}>
            <AppText variant="body" weight="extrabold">
              {month ? tr("За 2 месяца") : tr("За месяц")}
            </AppText>
            <AppText variant="body" weight="extrabold" color={colors.primaryDark}>
              {money(balance)} / {money(cap)}
            </AppText>
          </View>
          <View style={styles.track}>
            <View style={[styles.trackFill, { width: `${fill * 100}%` }]} />
          </View>
          <AppText variant="caption" color={colors.textSecondary}>
            {tr("До 4 000 Спарков в месяц — это до 4 000 ₸ за учёбу")}
          </AppText>
        </View>
      </Card>
      {shown >= REWARD_COUNT && !month && <Button title={tr("Промотать 2 месяца учёбы ⏩")} onPress={fastForward} />}
      {month && (
        <Animated.View entering={FadeInUp.springify()} style={styles.gap}>
          <SparkyBubble pose="cheer" text={tr("Два месяца учёбы — и на счету {n} Спарков! Выводить можно от 5 000 — давай выведем 💸", { n: money(MONTHS_BALANCE) })} />
          <Button title={tr("Вывести деньги")} icon="wallet" iconPosition="right" onPress={next} />
        </Animated.View>
      )}
    </Animated.View>
  );
}

function Withdraw({ next, balance, setBalance, celebrate }: StepProps) {
  const [amount, setAmount] = useState(5000);
  // choose → parent approves in Telegram → money is on the card
  const [phase, setPhase] = useState<"choose" | "ask" | "approved" | "done">("choose");
  const received = useCountUp(phase === "done" ? amount : 0, 1200);
  // Timers below must survive the tour's re-render every second: read the rest through a ref.
  const latest = useLatest({ amount, balance, setBalance, celebrate });

  useEffect(() => {
    if (phase === "ask") {
      const id = setTimeout(() => (playSound("tap"), setPhase("approved")), 1800);
      return () => clearTimeout(id);
    }
    if (phase === "approved") {
      const id = setTimeout(() => {
        const { amount: sum, balance: total, setBalance: set, celebrate: party } = latest.current;
        setPhase("done");
        set(total - sum);
        playSound("complete");
        party();
      }, 1200);
      return () => clearTimeout(id);
    }
  }, [phase, latest]);

  if (phase === "done") {
    return (
      <View style={styles.stepCenter}>
        <Animated.View entering={BounceIn.duration(900)}>
          <Mascot size={180} pose="coin" />
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(200).springify().damping(13)}>
          <Card style={styles.center}>
            <AppText variant="h1" align="center" color={colors.success}>
              +{money(received)}{"\u00A0₸"}
            </AppText>
            <AppText variant="h2" align="center">
              {tr("Деньги поступили на счёт! 🎉")}
            </AppText>
            <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
              {tr("Поздравляем! Продолжай в том же духе 💪")}
            </AppText>
            <Button title={tr("Дальше")} icon="arrow-forward" iconPosition="right" onPress={next} />
            <AppText variant="caption" align="center" color={colors.textMuted}>
              {tr("Это демо. В приложении вывод одобряет родитель в Telegram, а деньги приходят на его карту.")}
            </AppText>
          </Card>
        </Animated.View>
      </View>
    );
  }

  if (phase === "ask" || phase === "approved") {
    return (
      <Animated.View entering={ZoomIn.springify().damping(14)} style={styles.gap}>
        <Card>
          <View style={styles.tgHead}>
            <Mascot size={52} pose="telegram" />
            <View style={styles.flex}>
              <AppText variant="h4" weight="black">
                {tr("Sparky для родителей")}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {tr("бот в Telegram")}
              </AppText>
            </View>
          </View>
          <Animated.View entering={FadeInUp.delay(200)} style={styles.tgMsg}>
            <AppText variant="bodyLg" weight="semibold">
              {tr("Ваш ребёнок хочет вывести {sum} из Спарков 💸", { sum: `${money(amount)}\u00A0₸` })}
            </AppText>
            <AppText variant="body" color={colors.textSecondary}>
              {tr("Деньги придут на вашу карту. Одобрить?")}
            </AppText>
          </Animated.View>
          <View style={styles.optionsRow}>
            <View style={[styles.tgButton, phase === "approved" && styles.tgButtonOn]}>
              <AppText variant="body" weight="black" color={phase === "approved" ? colors.white : colors.text}>
                ✅ {tr("Одобрить")}
              </AppText>
            </View>
            <View style={[styles.tgButton, phase === "approved" && styles.faded]}>
              <AppText variant="body" weight="black">
                {tr("Отклонить")}
              </AppText>
            </View>
          </View>
          {phase === "approved" && (
            <Animated.View entering={FadeIn}>
              <AppText variant="bodyLg" weight="black" align="center" color={colors.success}>
                {tr("Родитель одобрил ✅")}
              </AppText>
            </Animated.View>
          )}
        </Card>
        <SparkyBubble pose="wink" text={tr("Родитель видит каждый вывод и одобряет его одной кнопкой")} />
      </Animated.View>
    );
  }

  return (
    <Animated.View entering={FadeInDown.springify().damping(14)} style={styles.gap}>
      <View style={styles.wallet}>
        <AppText variant="body" weight="extrabold" color={colors.onPrimary}>
          {tr("Кошелёк")}
        </AppText>
        <View style={styles.walletRow}>
          <SparkCoin size={44} />
          <AppText variant="h1" weight="black" color={colors.onPrimary} style={styles.walletBig}>
            {money(balance)}
          </AppText>
        </View>
        <AppText variant="bodyLg" weight="bold" color={colors.onPrimary}>
          {trPlural(balance, ["Спарк", "Спарка", "Спарков"])} = {money(balance)}{"\u00A0₸"}
        </AppText>
      </View>
      <Card>
        <AppText variant="h3">{tr("Сколько вывести?")}</AppText>
        <View style={styles.optionsRow}>
          {WITHDRAW_OPTIONS.map((a) => (
            <View key={a} style={styles.flex}>
              <Option label={`${money(a)}\u00A0₸`} check={false} onPress={() => (playSound("tap"), setAmount(a))} state={amount === a ? "right" : "idle"} />
            </View>
          ))}
        </View>
        <Button title={tr("Вывести {sum}", { sum: `${money(amount)}\u00A0₸` })} icon="cash" iconPosition="right" onPress={() => (playSound("pop"), setPhase("ask"))} />
      </Card>
    </Animated.View>
  );
}

function Finale({
  restart,
  replay,
  openApp,
  promoEndsAt,
  onCta,
}: StepProps & { restart: () => void; replay: () => void; openApp: () => void; promoEndsAt: number | null; onCta: () => void }) {
  return (
    <View style={styles.stepCenter}>
      <Animated.View entering={ZoomIn.springify().damping(9)}>
        <Mascot size={160} pose="cheer" />
      </Animated.View>
      {/* The parents' offer first: 6 + 6 months, the 5-hour timer, 9 raffle tickets. */}
      <Animated.View entering={FadeInDown.delay(150).springify().damping(14)} style={[styles.full, styles.gap]}>
        <OfferCard promoEndsAt={promoEndsAt} onCta={onCta} />
        <RaffleCard />
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(300).springify().damping(14)} style={styles.full}>
        <Card style={styles.center}>
          <AppText variant="h1" align="center">
            {tr("Вот так учатся в Sparky!")}
          </AppText>
          {[
            ["📚", tr("21 программа: код, ИИ и дизайн")],
            ["🐾", tr("Кот-наставник с ИИ — 24/7")],
            ["💰", tr("До 4 000 Спарков в месяц за учёбу")],
            ["👪", tr("Родитель видит успехи и одобряет вывод")],
          ].map(([icon, text]) => (
            <View key={text} style={styles.finaleRow}>
              <Text style={styles.rewardIcon}>{icon}</Text>
              <AppText variant="bodyLg" weight="bold" style={styles.flex}>
                {text}
              </AppText>
            </View>
          ))}
          <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
            {tr("А теперь — само приложение! Проходи уроки, спрашивай Sparky и копи Спарки, пока идёт демо.")}
          </AppText>
          <Button title={tr("Открыть приложение")} icon="rocket" iconPosition="right" onPress={openApp} />
          <View style={styles.parentNote}>
            <AppText variant="body" weight="bold" align="center">
              {tr("Родителям: чтобы подключить Sparky, напишите менеджеру, который прислал эту ссылку.")}
            </AppText>
          </View>
          <View style={styles.optionsRow}>
            <View style={styles.flex}>
              <Button title={tr("Ещё раз")} variant="secondary" size="sm" icon="refresh" onPress={restart} />
            </View>
            <View style={styles.flex}>
              <Button title={tr("Видео")} variant="secondary" size="sm" icon="play" onPress={replay} />
            </View>
          </View>
        </Card>
      </Animated.View>
    </View>
  );
}

// ---------- the tour ----------

function Ended({ reason }: { reason: DemoError | "time" }) {
  const info = reason === "time" ? DEMO_ERRORS.expired : DEMO_ERRORS[reason];
  return (
    <Animated.View entering={FadeIn.duration(400)} style={styles.endedLayer}>
      <Card style={[styles.center, styles.endedCard]}>
        <Mascot size={150} pose="sleep" />
        <AppText variant="h2" align="center">
          {tr(info.title)} ⏰
        </AppText>
        <AppText variant="bodyLg" align="center" color={colors.textSecondary}>
          {tr(info.text)}
        </AppText>
      </Card>
    </Animated.View>
  );
}

export function DemoTour({ token, endsAt, promoEndsAt }: { token: string; endsAt: number; promoEndsAt: number | null }) {
  const [stage, setStage] = useState<"video" | "promo" | "tour">("video");
  const [step, setStep] = useState(0);
  const [balance, setBalance] = useState(0);
  const [confetti, setConfetti] = useState(0);
  const [coins, setCoins] = useState(0);
  const [reward, setReward] = useState<{ id: number; amount: number; label: string } | null>(null);
  const [stopped, setStopped] = useState<DemoError | null>(null);
  const now = useNow(1000);
  const shownBalance = useCountUp(balance, 700);
  const left = endsAt - now;
  const ended: DemoError | "time" | null = stopped ?? (left <= 0 ? "time" : null);

  // A revoked link stops the demo within a minute.
  useEffect(() => {
    const id = setInterval(() => {
      checkDemo(token).then((access) => {
        if (!access.ok && (access.error === "revoked" || access.error === "expired" || access.error === "not_found")) setStopped(access.error);
      });
    }, 60_000);
    return () => clearInterval(id);
  }, [token]);

  // Analytics for the admin («Демо-доступ»): how far the parent got.
  const track = (event: DemoEvent, meta?: Record<string, number>) => trackDemo(token, event, meta);
  const stepId = STEPS[step].id;
  useEffect(() => {
    if (stage !== "tour") return;
    trackDemo(token, `tour_step:${stepId}`);
    if (stepId === "finale") trackDemo(token, "finale");
  }, [stage, stepId, token]);

  const celebrate = () => setConfetti((n) => n + 1);
  const earn = (amount: number, label: string, big = false) => {
    setBalance((b) => b + amount);
    setCoins((n) => n + 1);
    if (big) setConfetti((n) => n + 1);
    playSound("coin");
    const id = Date.now();
    setReward({ id, amount, label });
    setTimeout(() => setReward((r) => (r?.id === id ? null : r)), 1900);
  };
  const next = () => setStep((s) => Math.min(STEPS.length - 1, s + 1));
  const restart = () => {
    setBalance(0);
    setStep(0);
  };
  const openApp = async () => {
    playSound("unlock");
    await startDemoGuest(token, endsAt);
    router.replace("/(tabs)");
  };
  const props: StepProps = { next, earn, setBalance, balance, celebrate };
  const current = STEPS[step];

  if (stage === "video") {
    return (
      <View style={styles.videoStage}>
        <DemoVideo onDone={() => setStage("promo")} onEvent={track} />
        {ended && <Ended reason={ended} />}
      </View>
    );
  }

  if (stage === "promo") {
    return (
      <View style={styles.videoStage}>
        <DemoPromo token={token} promoEndsAt={promoEndsAt} onDone={() => setStage("tour")} />
        {ended && <Ended reason={ended} />}
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <DemoBackdrop colors={current.gradient} step={current.id} />
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <View style={styles.topBar}>
          <View style={styles.pill}>
            <SparkCoin size={22} />
            <Animated.View key={balance} entering={ZoomIn.springify().damping(10)}>
              <Text style={styles.pillText}>{money(shownBalance)}</Text>
            </Animated.View>
          </View>
          <View style={styles.demoPill}>
            <Text style={styles.demoPillText}>{tr("ДЕМО")}</Text>
          </View>
          <View style={[styles.pill, left < 60_000 && styles.pillHot]}>
            <Ionicons name="time" size={18} color={colors.white} />
            <Text style={styles.pillText}>{formatLeft(left)}</Text>
          </View>
        </View>
        <View style={styles.dots}>
          {STEPS.map((s, i) => (
            <View key={s.id} style={[styles.progressDot, i <= step && styles.progressDotOn, i === step && styles.progressDotNow]} />
          ))}
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View key={current.id} style={styles.stage}>
            {current.id === "welcome" && <Welcome {...props} />}
            {current.id === "theory" && <Theory {...props} />}
            {current.id === "quiz" && <Quiz {...props} />}
            {current.id === "fill" && <Fill {...props} />}
            {current.id === "done" && <LessonDone {...props} />}
            {current.id === "mentor" && <Mentor {...props} />}
            {current.id === "projects" && <Projects {...props} />}
            {current.id === "earn" && <EarnMore {...props} />}
            {current.id === "withdraw" && <Withdraw {...props} />}
            {current.id === "finale" && <Finale {...props} restart={restart} replay={() => setStage("video")} openApp={openApp} promoEndsAt={promoEndsAt} onCta={() => track("cta")} />}
          </View>
        </ScrollView>

        {reward && (
          <Animated.View key={reward.id} entering={ZoomIn.springify().damping(11)} exiting={FadeOut} style={styles.toast}>
            <SparkCoin size={30} />
            <View>
              <Text style={styles.toastAmount}>+{reward.amount} {trPlural(reward.amount, ["Спарк", "Спарка", "Спарков"])}</Text>
              <Text style={styles.toastLabel}>{reward.label}</Text>
            </View>
          </Animated.View>
        )}
      </SafeAreaView>
      <CoinFountain burst={coins} />
      <Confetti burst={confetti} />
      {ended && <Ended reason={ended} />}
    </View>
  );
}

const CARD_SHADOW = "0px 6px 0px rgba(21, 23, 29, 0.14), 0px 18px 40px rgba(21, 23, 29, 0.18)";

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#8B5CF6",
    overflow: "hidden",
  },
  videoStage: {
    flex: 1,
    backgroundColor: "#000",
  },
  safe: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 8,
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
  },
  pill: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: "rgba(21, 23, 29, 0.45)",
  },
  pillHot: {
    backgroundColor: colors.error,
  },
  pillText: {
    fontFamily: fonts.black,
    fontSize: 17,
    color: colors.white,
  },
  demoPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.white,
    boxShadow: "0px 3px 0px rgba(21, 23, 29, 0.18)",
  },
  demoPillText: {
    fontFamily: fonts.black,
    fontSize: 13,
    letterSpacing: 2,
    color: colors.primaryDark,
  },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 5,
    paddingTop: 10,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255, 255, 255, 0.35)",
  },
  progressDotOn: {
    backgroundColor: "rgba(255, 255, 255, 0.85)",
  },
  progressDotNow: {
    width: 22,
    backgroundColor: colors.white,
  },
  scroll: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 40,
    justifyContent: "center",
  },
  stage: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
  },
  stepCenter: {
    alignItems: "center",
    gap: 6,
  },
  card: {
    gap: 14,
    padding: 20,
    borderRadius: 28,
    backgroundColor: colors.white,
    boxShadow: CARD_SHADOW,
    width: "100%",
  },
  center: {
    alignItems: "center",
  },
  full: {
    width: "100%",
  },
  gap: {
    gap: 14,
  },
  gapSm: {
    gap: 10,
  },
  flex: {
    flex: 1,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  chip: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  editor: {
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: codeColors.background,
  },
  editorBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: codeColors.header,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  editorTitle: {
    flex: 1,
    textAlign: "center",
    marginRight: 36,
    fontFamily: fonts.mono,
    fontSize: 12,
    color: codeColors.comment,
  },
  editorBody: {
    padding: 14,
    gap: 4,
  },
  codeRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  lineNo: {
    width: 18,
    marginRight: 10,
    fontFamily: fonts.mono,
    fontSize: 14,
    lineHeight: 22,
    color: codeColors.gutter,
  },
  codeText: {
    flexShrink: 1,
    fontFamily: fonts.monoBold,
    fontSize: 15,
    lineHeight: 22,
    color: codeColors.plain,
  },
  cursor: {
    width: 9,
    height: 19,
    marginLeft: 2,
    marginTop: 2,
    backgroundColor: colors.primary,
  },
  output: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: "#11141A",
  },
  option: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: colors.border,
  },
  optionText: {
    fontFamily: fonts.extrabold,
    fontSize: 17,
    textAlign: "center",
  },
  optionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  faded: {
    opacity: 0.4,
  },
  bubbleRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  bubble: {
    flex: 1,
    padding: 14,
    borderRadius: 20,
    borderBottomLeftRadius: 6,
    backgroundColor: colors.white,
    boxShadow: CARD_SHADOW,
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  stat: {
    flex: 1,
    alignItems: "center",
    gap: 2,
    paddingVertical: 14,
    borderRadius: 18,
  },
  chatCard: {
    gap: 12,
  },
  chatHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  chat: {
    maxHeight: 420,
  },
  chatList: {
    gap: 10,
  },
  msg: {
    maxWidth: "88%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  msgKid: {
    alignSelf: "flex-end",
    backgroundColor: colors.primary,
    borderBottomRightRadius: 6,
  },
  msgBot: {
    alignSelf: "flex-start",
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 6,
  },
  typing: {
    paddingVertical: 8,
  },
  quickReply: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colors.primaryBorder,
    backgroundColor: colors.primaryTint,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  tileWrap: {
    width: "47%",
    flexGrow: 1,
  },
  tile: {
    minHeight: 120,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: 12,
    borderRadius: 24,
    backgroundColor: colors.white,
    boxShadow: CARD_SHADOW,
  },
  tileOpen: {
    borderWidth: 3,
    borderColor: colors.primary,
  },
  tileEmoji: {
    fontSize: 44,
  },
  tileEmojiBig: {
    fontSize: 56,
  },
  rewardRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 18,
    backgroundColor: colors.primaryTint,
  },
  rewardIcon: {
    fontSize: 28,
  },
  rewardAmount: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  monthBox: {
    gap: 8,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.surface,
  },
  track: {
    height: 14,
    borderRadius: 7,
    overflow: "hidden",
    backgroundColor: colors.border,
  },
  trackFill: {
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.primary,
  },
  wallet: {
    gap: 6,
    padding: 22,
    borderRadius: 28,
    backgroundColor: colors.primary,
    boxShadow: `0px 7px 0px ${lipOf(colors.primary)}, 0px 18px 40px rgba(21, 23, 29, 0.2)`,
  },
  walletRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  walletBig: {
    fontSize: 48,
    lineHeight: 56,
  },
  tgHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  tgMsg: {
    gap: 6,
    padding: 14,
    borderRadius: 18,
    borderTopLeftRadius: 6,
    backgroundColor: colors.blueSoft,
  },
  tgButton: {
    flex: 1,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  tgButtonOn: {
    backgroundColor: colors.success,
    transform: [{ scale: 1.04 }],
  },
  finaleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    width: "100%",
  },
  parentNote: {
    width: "100%",
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.primaryTint,
    borderWidth: 2,
    borderColor: colors.primaryBorder,
  },
  toast: {
    position: "absolute",
    top: 92,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: colors.white,
    boxShadow: "0px 5px 0px rgba(21, 23, 29, 0.15), 0px 14px 30px rgba(21, 23, 29, 0.25)",
    zIndex: 60,
  },
  toastAmount: {
    fontFamily: fonts.black,
    fontSize: 20,
    color: colors.primaryDark,
  },
  toastLabel: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.textSecondary,
  },
  endedLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    backgroundColor: "rgba(21, 23, 29, 0.6)",
    zIndex: 80,
  },
  endedCard: {
    maxWidth: 440,
  },
});
