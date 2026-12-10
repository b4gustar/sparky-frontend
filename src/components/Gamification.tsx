import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View, ViewStyle } from "react-native";

import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { ArtImage } from "@/components/illustrations/Art";
import { ProgressBar } from "@/components/ProgressBar";
import { colors, radius, sheet } from "@/constants/theme";
import { getAvatar } from "@/data/avatars";
import { getStage, rankFor } from "@/data/ranks";
import { rankUp } from "@/lib/celebrate";
import { useMyCat } from "@/lib/myCat";
import { sendBrag } from "@/lib/family";
import { formatNumber } from "@/lib/sparks";
import { MedalStatus, useMedals } from "@/lib/medals";
import { REACTIONS, useFamilyStore } from "@/store/familyStore";
import { useProfileStore } from "@/store/profileStore";
import { useProgressStore } from "@/store/progressStore";
import { useWalletStore } from "@/store/walletStore";
import { tr } from "@/i18n/ui";

const FRAME_STYLES = {
  gold: { borderColor: "#FFCB00", boxShadow: "0px 0px 0px 2px #B9800F" },
  neon: { borderColor: "#22E4FF", boxShadow: "0px 0px 14px rgba(34, 228, 255, 0.8)" },
} as const;

/** The student's cat avatar in a colored circle, with the shop frame when one is equipped. */
export function UserAvatar({ size, withFrame = true }: { size: number; withFrame?: boolean }) {
  const avatar = getAvatar(useProfileStore((s) => s.avatar));
  const frame = useWalletStore((s) => s.frame);
  const border = Math.max(2, Math.round(size / 20));
  return (
    <View
      style={[
        { borderRadius: size, borderWidth: border, borderColor: "transparent" },
        withFrame && frame ? FRAME_STYLES[frame] : null,
      ]}
    >
      <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: avatar.color }]}>
        <ArtImage id={avatar.art} size={size * 0.96} style={{ marginTop: size * 0.08 }} label={tr("Аватар {name}", { name: tr(avatar.name) })} />
      </View>
    </View>
  );
}

/** Current rank, the cat stage that goes with it and progress to the next rank. */
export function RankCard({ xp, onPress, style }: { xp: number; onPress?: () => void; style?: ViewStyle }) {
  const { rank, next, progress, left } = rankFor(xp);
  const cat = useMyCat();
  const stageName = tr(cat.stageName(rank.stage));
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.rank, pressed && styles.pressed, style]}
      accessibilityRole={onPress ? "button" : undefined}
    >
      <View style={styles.rankArt}>
        <ArtImage id={cat.art(rank.stage)} size={96} label={`${tr(cat.name)} — ${stageName.toLowerCase()}`} />
      </View>
      <View style={styles.rankText}>
        <AppText variant="caption" color={colors.primaryDark}>
          {tr("Ранг {n} из 10: {stage}", { n: rank.level, stage: stageName.toLowerCase() })}
        </AppText>
        <AppText variant="h3">{tr(rank.name)}</AppText>
        <View style={styles.rankTrack}>
          <ProgressBar progress={progress} height={8} trackColor={colors.white} />
        </View>
        <AppText variant="caption">
          {next ? tr("Ещё {n} XP до ранга «{rank}»", { n: formatNumber(left), rank: tr(next.name) }) : tr("Высший ранг — ты легенда!")}
        </AppText>
      </View>
      {onPress && <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />}
    </Pressable>
  );
}

/** One medal: colored when earned, a gray silhouette with the condition otherwise. */
export function MedalTile({ status, size = 64 }: { status: MedalStatus; size?: number }) {
  const { medal, earned, current, target } = status;
  const hidden = medal.secret && !earned;
  return (
    <View style={[styles.medal, { width: size + 28 }]}>
      <ArtImage id={medal.art} size={size} muted={!earned} label={hidden ? tr("Секретная медаль") : tr(medal.name)} />
      <AppText variant="caption" weight="bold" align="center" numberOfLines={2} color={earned ? colors.text : colors.textSecondary}>
        {hidden ? tr("Секрет") : tr(medal.name)}
      </AppText>
      {!earned && !hidden && medal.soon && (
        <AppText variant="caption" align="center" color={colors.textMuted}>
          {tr("Скоро")}
        </AppText>
      )}
      {!earned && !hidden && !medal.soon && target > 1 && (
        <AppText variant="caption" align="center" color={colors.textMuted}>
          {current}/{target}
        </AppText>
      )}
    </View>
  );
}

/** A row of medals for the profile: earned first. */
export function MedalShelf({ statuses, limit = 8 }: { statuses: MedalStatus[]; limit?: number }) {
  const earned = statuses.filter((s) => s.earned).length;
  const sorted = [...statuses].sort((a, b) => Number(b.earned) - Number(a.earned));
  return (
    <Pressable
      onPress={() => router.push("/medals")}
      style={({ pressed }) => [styles.shelf, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={tr("Медали: {n} из {total}", { n: earned, total: statuses.length })}
    >
      <View style={styles.shelfHeader}>
        <AppText weight="bold" style={styles.flex}>
          {tr("Получено {n} из {total}", { n: earned, total: statuses.length })}
        </AppText>
        <AppText variant="bodySm" weight="bold" color={colors.primaryDark}>
          {tr("Все медали")}
        </AppText>
        <Ionicons name="chevron-forward" size={16} color={colors.primaryDark} />
      </View>
      <View style={styles.shelfRow}>
        {sorted.slice(0, limit).map((status) => (
          <MedalTile key={status.medal.id} status={status} size={48} />
        ))}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  avatar: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  rank: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.primaryTint,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.ink,
    boxShadow: `0px 4px 0px ${colors.ink}`,
    padding: 12,
  },
  rankTrack: {
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.ink,
    overflow: "hidden",
  },
  rankArt: {
    width: 96,
    height: 96,
  },
  rankText: {
    flex: 1,
    gap: 4,
  },
  pressed: {
    transform: [{ translateY: 2 }],
  },
  medal: {
    alignItems: "center",
    gap: 2,
  },
  shelf: {
    borderRadius: radius.lg,
    padding: 14,
    gap: 12,
    ...sheet,
  },
  shelfHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  shelfRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
  },
  news: {
    alignSelf: "stretch",
    gap: 8,
    backgroundColor: colors.primaryTint,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.primaryBorder,
    padding: 10,
  },
  newsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  reaction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.primaryTint,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.primaryBorder,
    padding: 14,
  },
  reactionEmoji: {
    fontSize: 34,
  },
});

/**
 * Rank-ups and medals earned by the session that just finished. Captures them once on mount and
 * marks the medals as seen, so each one is celebrated a single time.
 */
export function NewAchievements({ xpGained }: { xpGained: number }) {
  const totalXp = useProgressStore((s) => s.totalXp);
  const seen = useProfileStore((s) => s.seenMedals);
  const markMedalsSeen = useProfileStore((s) => s.markMedalsSeen);
  const medals = useMedals();
  const cat = useMyCat();
  const [news] = useState(() => {
    // The full-screen rank-up moment is SessionCelebrations; this card stays in the summary.
    return {
      rank: rankUp(totalXp, xpGained)?.to ?? null,
      medals: medals.filter((m) => m.earned && !seen.includes(m.medal.id)).map((m) => m.medal),
    };
  });

  useEffect(() => {
    if (news.medals.length > 0) markMedalsSeen(news.medals.map((m) => m.id));
  }, [news, markMedalsSeen]);

  if (!news.rank && news.medals.length === 0) return null;
  const stage = news.rank ? getStage(news.rank.stage) : null;
  return (
    <View style={styles.news}>
      {news.rank && stage && (
        <Pressable
          onPress={() => router.push("/ranks")}
          style={({ pressed }) => [styles.newsRow, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={tr("Новый ранг: {rank}. Открыть", { rank: tr(news.rank.name) })}
        >
          <ArtImage id={cat.art(stage.id)} size={56} label={tr(cat.stageName(stage.id))} />
          <View style={styles.flex}>
            <AppText variant="caption" weight="extrabold" color={colors.primaryDark}>
              {tr("Новый ранг!")}
            </AppText>
            <AppText weight="extrabold">{tr(news.rank.name)}</AppText>
            <AppText variant="caption">
              {tr("{cat} теперь — {stage}", { cat: tr(cat.name), stage: tr(cat.stageName(stage.id)).toLowerCase() })}
            </AppText>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>
      )}
      {news.medals.map((medal) => (
        <View key={medal.id} style={styles.newsRow}>
          <ArtImage id={medal.art} size={56} label={tr(medal.name)} />
          <View style={styles.flex}>
            <AppText variant="caption" weight="extrabold" color={colors.primaryDark}>
              {tr("Новая медаль!")}
            </AppText>
            <AppText weight="extrabold">{tr(medal.name)}</AppText>
            <AppText variant="caption">{tr(medal.condition)}</AppText>
          </View>
        </View>
      ))}
    </View>
  );
}


/** «Показать родителю»: sends the result to the parent's cabinet once. */
export function ShowParentButton({ title, emoji }: { title: string; emoji: string }) {
  const brag = useFamilyStore((s) => s.brag);
  const linked = useFamilyStore((s) => s.parent.linked);
  const [sent, setSent] = useState(false);
  if (!linked) {
    return <Button title={tr("Подключить родителя")} icon="paper-plane-outline" iconPosition="left" variant="outline" onPress={() => router.push("/parent")} />;
  }
  return (
    <Button
      title={sent ? tr("Отправлено родителю ✓") : tr("Показать родителю")}
      icon={sent ? undefined : "heart-outline"}
      iconPosition="left"
      variant="outline"
      disabled={sent}
      onPress={() => {
        const id = brag(title, emoji);
        setSent(true);
        void sendBrag(id, `${emoji} ${title}`).catch(() => setSent(false));
      }}
    />
  );
}

/** Home banner: the parent reacted to something the child showed. */
export function ParentReactions() {
  const brags = useFamilyStore((s) => s.brags);
  const markReactionsSeen = useFamilyStore((s) => s.markReactionsSeen);
  const fresh = brags.filter((b) => b.reaction && !b.seen);
  if (fresh.length === 0) return null;
  const latest = fresh[0];
  return (
    <View style={styles.reaction}>
      <Text style={styles.reactionEmoji}>{REACTIONS[latest.reaction!]}</Text>
      <View style={styles.flex}>
        <AppText weight="extrabold">{tr("Родитель оценил!")}</AppText>
        <AppText variant="bodySm" color={colors.textSecondary}>
          {tr(latest.title)}
          {fresh.length > 1 ? tr(" и ещё {n}", { n: fresh.length - 1 }) : ""}
        </AppText>
      </View>
      <Pressable onPress={markReactionsSeen} hitSlop={10} accessibilityLabel={tr("Скрыть")}>
        <Ionicons name="close" size={20} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}
