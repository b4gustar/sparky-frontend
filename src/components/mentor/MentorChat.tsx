import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { Mascot } from "@/components/illustrations/Mascot";
import { RichText } from "@/components/RichText";
import { colors, fonts, radius, shadows } from "@/constants/theme";
import { getCourse, getNextLesson } from "@/data";
import { tr } from "@/i18n/ui";
import { displayName, useAppAuth } from "@/lib/auth";
import { createId } from "@/lib/date";
import { useScrollToEndWithKeyboard } from "@/lib/keyboard";
import { fetchMentorStatus, MentorLimitError, streamMentorReply } from "@/lib/mentor";
import { useCourseStore } from "@/store/courseStore";
import { MentorMessage, useMentorStore } from "@/store/mentorStore";
import { useProfileStore } from "@/store/profileStore";
import { useProgressStore } from "@/store/progressStore";
import { CourseId } from "@/types/learning";

import { TypingDots } from "./TypingDots";

type IconName = keyof typeof Ionicons.glyphMap;
type Status = "checking" | "online" | "not-configured" | "offline";

const STATUS_LABEL: Record<Status, { text: string; color: string }> = {
  checking: { text: "подключаюсь…", color: colors.warning },
  online: { text: "онлайн", color: colors.success },
  "not-configured": { text: "скоро будет онлайн", color: colors.textMuted },
  offline: { text: "нет связи", color: colors.error },
};

const FIRST_QUESTION: Record<CourseId, string> = {
  python: "Объясни, как работает цикл for в Python",
  javascript: "Чем let отличается от const?",
  web: "Как сделать красивую кнопку на CSS?",
  lua: "Как сделать лаву, которая отнимает жизни в Roblox?",
  ai: "Как написать хороший промпт для нейросети?",
  design: "Как подобрать цвета для своего приложения?",
  scratch: "Как сделать, чтобы спрайт прыгал в Scratch?",
  pygame: "Как сделать, чтобы герой не убегал за край экрана?",
  bots: "Как добавить кнопки в Telegram-бота?",
  cpp: "Зачем в C++ писать #include <iostream>?",
  unity: "Как сделать прыжок персонажа в Unity?",
  neuro: "Как проверить, не выдумала ли нейросеть ответ?",
  java: "Что такое класс в Java простыми словами?",
  ml: "Чем обучающие данные отличаются от тестовых?",
  "ai-art": "Как описать стиль картинки в промпте?",
  data: "Как посчитать среднее значение столбца в pandas?",
  cv: "Как компьютер видит картинку?",
  blender: "Как сделать модель гладкой в Blender?",
  graphic: "Как подобрать шрифты, чтобы они сочетались?",
  mobile: "Как сделать кнопку-счётчик в React Native?",
  cyber: "Как придумать надёжный пароль и не забыть его?",
};

interface MentorChatProps {
  variant: "tab" | "modal";
  /** Sent automatically once (the "ask about my mistake" flow). */
  initialPrompt?: string;
  /** Short answer from the lesson for `initialPrompt`, shown instead of an error when the free questions are used up. */
  fallbackReply?: string;
  onClose?: () => void;
}

export function MentorChat({ variant, initialPrompt, fallbackReply, onClose }: MentorChatProps) {
  const { user, getToken } = useAppAuth();
  const courseId = useCourseStore((s) => s.selectedCourse);
  const completed = useProgressStore((s) => s.completedLessons);
  const markMentorUsed = useProgressStore((s) => s.markMentorUsed);
  const countMentorQuestion = useProfileStore((s) => s.countMentorQuestion);
  const messages = useMentorStore((s) => s.messages);
  const { add, append, update, remove, clear } = useMentorStore.getState();

  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [status, setStatus] = useState<Status>("checking");
  const [left, setLeft] = useState<number | null>(null);
  const [limit, setLimit] = useState(5);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<ScrollView>(null);

  // The list shrinks when the keyboard opens: keep the latest message in sight.
  const onScrollLayout = useScrollToEndWithKeyboard(scrollRef);
  const autoSent = useRef(false);

  const course = getCourse(courseId);
  const name = displayName(user);

  useEffect(() => {
    let active = true;
    void getToken()
      .then((token) => fetchMentorStatus(token))
      .then((s) => {
        if (!active) return;
        setStatus(s ? (s.configured ? "online" : "not-configured") : "offline");
        setLeft(s?.left ?? null);
        if (s?.limit) setLimit(s.limit);
      });
    return () => {
      active = false;
    };
    // Статус и остаток вопросов проверяем один раз при открытии чата (getToken новый на каждый рендер)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || streaming) return;

    const history = useMentorStore
      .getState()
      .messages.filter((m) => m.status === "done" && m.content)
      .map(({ role, content: c }) => ({ role, content: c }));
    const userMessage: MentorMessage = { id: createId(), role: "user", content, status: "done" };
    const reply: MentorMessage = { id: createId(), role: "assistant", content: "", status: "streaming" };
    add(userMessage);
    add(reply);
    setInput("");
    markMentorUsed();
    countMentorQuestion();

    const controller = new AbortController();
    abortRef.current = controller;
    setStreaming(true);
    try {
      await streamMentorReply({
        messages: [...history, { role: "user" as const, content }].slice(-20),
        context: {
          courseName: course?.name,
          lessonTitle: courseId ? getNextLesson(courseId, completed)?.title : undefined,
          studentName: name,
        },
        token: await getToken(),
        signal: controller.signal,
        onText: (t) => append(reply.id, t),
      });
      update(reply.id, { status: "done" });
      setStatus("online");
      setLeft((n) => (n === null ? null : Math.max(0, n - 1)));
    } catch (err) {
      const partial = useMentorStore.getState().messages.find((m) => m.id === reply.id)?.content;
      if (controller.signal.aborted) {
        update(reply.id, { status: partial ? "done" : "error", content: partial || tr("Ответ остановлен.") });
      } else {
        const message = err instanceof Error ? err.message : tr("Что-то пошло не так.");
        const limited = err instanceof MentorLimitError || /закончились/.test(message);
        if (limited) setLeft(0);
        if (limited && !partial && fallbackReply && content === initialPrompt?.trim()) {
          // Out of free questions: a short answer from the lesson instead of a bare refusal.
          update(reply.id, { status: "done", content: fallbackReply });
        } else {
          update(reply.id, { status: "error", content: partial ? `${partial}\n\n⚠️ ${message}` : message });
        }
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
    }
  };

  // Drops the failed question/answer pair and asks the same question again.
  const retry = (failedId: string) => {
    const index = messages.findIndex((m) => m.id === failedId);
    const question = messages.slice(0, index).reverse().find((m) => m.role === "user");
    if (!question || streaming) return;
    remove([question.id, failedId]);
    send(question.content);
  };

  useEffect(() => {
    if (initialPrompt && !autoSent.current) {
      autoSent.current = true;
      send(initialPrompt);
    }
    // Runs once for the prompt passed in from a lesson.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const suggestions: { icon: IconName; text: string }[] = [
    { icon: "bulb-outline", text: tr(courseId ? FIRST_QUESTION[courseId] : "Что такое программирование?") },
    { icon: "bug-outline", text: tr("Как искать ошибки в своём коде?") },
    {
      icon: "game-controller-outline",
      text: course ? tr("Придумай мне небольшую задачку по {course}", { course: tr(course.name) }) : tr("Придумай мне небольшую задачку"),
    },
    { icon: "rocket-outline", text: tr("Что мне изучить дальше?") },
  ];
  const statusLabel = STATUS_LABEL[status];

  return (
    <SafeAreaView style={styles.safe} edges={variant === "modal" ? ["top", "bottom"] : ["top"]}>
      <View style={styles.header}>
        {variant === "modal" && (
          <Pressable onPress={onClose} hitSlop={10} accessibilityLabel={tr("Закрыть")} style={styles.headerButton}>
            <Ionicons name="chevron-down" size={26} color={colors.text} />
          </Pressable>
        )}
        <View style={styles.avatar}>
          {/* The avatar is a round badge: it fills the frame inside the 2 pt border. */}
          <Mascot size={42} pose="avatar" />
        </View>
        <View style={styles.headerText}>
          <AppText variant="h4" weight="extrabold">
            Sparky
          </AppText>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: statusLabel.color }]} />
            <AppText variant="caption">{tr("Кот-наставник: {status}", { status: tr(statusLabel.text) })}</AppText>
          </View>
        </View>
        {messages.length > 0 && (
          <Pressable
            onPress={() => {
              abortRef.current?.abort();
              clear();
            }}
            hitSlop={10}
            style={styles.headerButton}
            accessibilityLabel={tr("Новый чат")}
          >
            <Ionicons name="create-outline" size={23} color={colors.text} />
          </Pressable>
        )}
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior="padding" automaticOffset>
        <ScrollView
          ref={scrollRef}
          onLayout={onScrollLayout}
          style={styles.flex}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.length === 0 ? (
            <Animated.View entering={FadeIn.duration(300)} style={styles.empty}>
              <Mascot size={130} pose="laptop" />
              <AppText variant="h3" align="center">
                {tr("Привет, {name}! Я Sparky", { name })}
              </AppText>
              <AppText variant="body" align="center" color={colors.textSecondary} style={styles.emptyText}>
                {tr("Спрашивай про код, ошибки и задачи — объясню простыми словами и с примерами.")}
              </AppText>
              <View style={styles.suggestions}>
                {suggestions.map((s) => (
                  <Pressable
                    key={s.text}
                    onPress={() => send(s.text)}
                    style={({ pressed }) => [styles.suggestion, pressed && styles.suggestionPressed]}
                  >
                    <View style={styles.suggestionIcon}>
                      <Ionicons name={s.icon} size={18} color={colors.primaryDark} />
                    </View>
                    <AppText variant="body" weight="semibold" style={styles.flex}>
                      {s.text}
                    </AppText>
                    <Ionicons name="arrow-forward" size={16} color={colors.textMuted} />
                  </Pressable>
                ))}
              </View>
            </Animated.View>
          ) : (
            messages.map((m) => <Bubble key={m.id} message={m} onRetry={() => retry(m.id)} />)
          )}
        </ScrollView>

        {messages.length === 0 && (status === "not-configured" || status === "offline") && (
          <View style={styles.notice}>
            <Ionicons name="construct-outline" size={18} color={colors.streak} />
            <AppText variant="bodySm" style={styles.flex}>
              {__DEV__
                ? status === "not-configured"
                  ? "Наставник ещё не подключён: добавьте ANTHROPIC_API_KEY в файл .env и перезапустите npx expo start."
                  : "Сервер наставника недоступен. Запустите приложение через npx expo start или укажите EXPO_PUBLIC_API_URL."
                : tr("Sparky пока учится отвечать на вопросы и скоро будет онлайн. А пока загляни в конспекты и карточки!")}
            </AppText>
          </View>
        )}

        {left !== null && status === "online" && (
          // Free questions are counted in total (src/lib/access.ts); full access lifts the limit.
          <Pressable
            onPress={() => router.push("/unlock")}
            style={[styles.quota, left === 0 && styles.quotaOut]}
            accessibilityRole="button"
            testID="mentor-quota"
          >
            <Ionicons name={left === 0 ? "lock-closed" : "chatbubbles-outline"} size={16} color={left === 0 ? colors.primaryDark : colors.textSecondary} />
            <AppText variant="bodySm" weight="bold" color={left === 0 ? colors.primaryDark : colors.textSecondary} style={styles.flex}>
              {left === 0
                ? tr("Бесплатные вопросы закончились. С полным доступом Sparky отвечает без ограничений →")
                : tr("Бесплатных вопросов осталось: {left} из {limit}", { left, limit })}
            </AppText>
          </Pressable>
        )}

        <View style={styles.composer}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={tr("Спроси Sparky…")}
            placeholderTextColor={colors.textMuted}
            multiline
            style={styles.input}
            maxLength={2000}
            testID="mentor-input"
          />
          {streaming ? (
            <Pressable
              onPress={() => abortRef.current?.abort()}
              style={[styles.send, styles.stop]}
              accessibilityLabel={tr("Остановить ответ")}
            >
              <Ionicons name="stop" size={16} color={colors.white} />
            </Pressable>
          ) : (
            <Pressable
              onPress={() => send(input)}
              disabled={!input.trim() || left === 0}
              style={[styles.send, (!input.trim() || left === 0) && styles.sendDisabled]}
              accessibilityLabel={tr("Отправить")}
              testID="mentor-send"
            >
              <Ionicons name="arrow-up" size={20} color={colors.onPrimary} />
            </Pressable>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Bubble({ message, onRetry }: { message: MentorMessage; onRetry: () => void }) {
  if (message.role === "user") {
    return (
      <Animated.View entering={FadeInDown.duration(200)} style={[styles.bubble, styles.userBubble]}>
        <RichText text={message.content} />
      </Animated.View>
    );
  }

  return (
    <Animated.View entering={FadeInDown.duration(200)} style={styles.assistantRow}>
      <View style={styles.smallAvatar}>
        <Mascot size={29} pose="avatar" />
      </View>
      <View
        style={[styles.bubble, styles.assistantBubble, message.status === "error" && styles.errorBubble]}
      >
        {message.status === "streaming" && !message.content ? (
          <TypingDots />
        ) : (
          <RichText text={message.content} copyableCode />
        )}
        {message.status === "error" && (
          <Pressable onPress={onRetry} style={styles.retry} hitSlop={8}>
            <Ionicons name="refresh" size={14} color={colors.primaryDark} />
            <AppText variant="bodySm" weight="bold" color={colors.primaryDark}>
              {tr("Повторить")}
            </AppText>
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  quota: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  quotaOut: {
    backgroundColor: colors.primaryTint,
  },
  safe: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.paper,
    borderBottomWidth: 2,
    borderBottomColor: colors.border,
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: colors.ink,
    overflow: "hidden",
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: {
    flex: 1,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  list: {
    flexGrow: 1,
    padding: 16,
    gap: 12,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
  },
  emptyText: {
    maxWidth: 300,
    marginBottom: 12,
  },
  suggestions: {
    alignSelf: "stretch",
    gap: 10,
  },
  suggestion: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 56,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.ink,
    boxShadow: `0px 3px 0px ${colors.ink}`,
    padding: 12,
  },
  suggestionPressed: {
    backgroundColor: colors.primaryTint,
    transform: [{ translateY: 2 }],
    boxShadow: `0px 1px 0px ${colors.ink}`,
  },
  suggestionIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.ink,
    backgroundColor: colors.blueSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  bubble: {
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 11,
    maxWidth: "88%",
  },
  userBubble: {
    alignSelf: "flex-end",
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.ink,
    borderBottomRightRadius: 6,
  },
  assistantRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  smallAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.ink,
    overflow: "hidden",
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  assistantBubble: {
    flexShrink: 1,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderBottomLeftRadius: 6,
    ...shadows.soft,
  },
  errorBubble: {
    borderWidth: 1.5,
    borderColor: "#FFC9C9",
  },
  retry: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 8,
  },
  notice: {
    flexDirection: "row",
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.primaryBorder,
    borderStyle: "dashed",
    backgroundColor: colors.streakSoft,
  },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.paper,
    borderTopWidth: 2,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    minHeight: 46,
    maxHeight: 130,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 23,
    paddingHorizontal: 18,
    paddingTop: 13,
    paddingBottom: 13,
    fontFamily: fonts.medium,
    fontSize: 15,
    color: colors.text,
    outlineStyle: "none",
  } as object,
  send: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.ink,
    boxShadow: `0px 3px 0px ${colors.ink}`,
    alignItems: "center",
    justifyContent: "center",
  },
  sendDisabled: {
    backgroundColor: colors.surface,
    borderColor: "#D9CCBA",
    boxShadow: "none",
  },
  stop: {
    backgroundColor: colors.text,
  },
});
