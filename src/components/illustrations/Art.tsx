import { Image, ImageSourcePropType, StyleProp, View, ViewStyle } from "react-native";

// Raster art beyond the mascot poses: cat stages, avatars, medals, leagues, IT archetypes and
// roles. Originals live in art/sparky/next/; `npm run optimize-art` writes the files required here.

export const ART = {
  "stage-1": require("../../../assets/images/sparky/next/stage-1-kitten.png"),
  "stage-2": require("../../../assets/images/sparky/next/stage-2-glasses.png"),
  "stage-3": require("../../../assets/images/sparky/next/stage-3-laptop.png"),
  "stage-4": require("../../../assets/images/sparky/next/stage-4-hoodie.png"),
  "stage-5": require("../../../assets/images/sparky/next/stage-5-cyborg.png"),
  "stage-6": require("../../../assets/images/sparky/next/stage-6-golden.png"),
  // <own-cat-stages> — every avatar's cat at the 6 stages (generated, see scripts/cat-stages.mjs)
  "stage-01-1": require("../../../assets/images/sparky/next/stages/01-stage-1.png"),
  "stage-01-2": require("../../../assets/images/sparky/next/stages/01-stage-2.png"),
  "stage-01-3": require("../../../assets/images/sparky/next/stages/01-stage-3.png"),
  "stage-01-4": require("../../../assets/images/sparky/next/stages/01-stage-4.png"),
  "stage-01-5": require("../../../assets/images/sparky/next/stages/01-stage-5.png"),
  "stage-01-6": require("../../../assets/images/sparky/next/stages/01-stage-6.png"),
  "stage-02-1": require("../../../assets/images/sparky/next/stages/02-stage-1.png"),
  "stage-02-2": require("../../../assets/images/sparky/next/stages/02-stage-2.png"),
  "stage-02-3": require("../../../assets/images/sparky/next/stages/02-stage-3.png"),
  "stage-02-4": require("../../../assets/images/sparky/next/stages/02-stage-4.png"),
  "stage-02-5": require("../../../assets/images/sparky/next/stages/02-stage-5.png"),
  "stage-02-6": require("../../../assets/images/sparky/next/stages/02-stage-6.png"),
  "stage-03-1": require("../../../assets/images/sparky/next/stages/03-stage-1.png"),
  "stage-03-2": require("../../../assets/images/sparky/next/stages/03-stage-2.png"),
  "stage-03-3": require("../../../assets/images/sparky/next/stages/03-stage-3.png"),
  "stage-03-4": require("../../../assets/images/sparky/next/stages/03-stage-4.png"),
  "stage-03-5": require("../../../assets/images/sparky/next/stages/03-stage-5.png"),
  "stage-03-6": require("../../../assets/images/sparky/next/stages/03-stage-6.png"),
  "stage-04-1": require("../../../assets/images/sparky/next/stages/04-stage-1.png"),
  "stage-04-2": require("../../../assets/images/sparky/next/stages/04-stage-2.png"),
  "stage-04-3": require("../../../assets/images/sparky/next/stages/04-stage-3.png"),
  "stage-04-4": require("../../../assets/images/sparky/next/stages/04-stage-4.png"),
  "stage-04-5": require("../../../assets/images/sparky/next/stages/04-stage-5.png"),
  "stage-04-6": require("../../../assets/images/sparky/next/stages/04-stage-6.png"),
  "stage-05-1": require("../../../assets/images/sparky/next/stages/05-stage-1.png"),
  "stage-05-2": require("../../../assets/images/sparky/next/stages/05-stage-2.png"),
  "stage-05-3": require("../../../assets/images/sparky/next/stages/05-stage-3.png"),
  "stage-05-4": require("../../../assets/images/sparky/next/stages/05-stage-4.png"),
  "stage-05-5": require("../../../assets/images/sparky/next/stages/05-stage-5.png"),
  "stage-05-6": require("../../../assets/images/sparky/next/stages/05-stage-6.png"),
  "stage-06-1": require("../../../assets/images/sparky/next/stages/06-stage-1.png"),
  "stage-06-2": require("../../../assets/images/sparky/next/stages/06-stage-2.png"),
  "stage-06-3": require("../../../assets/images/sparky/next/stages/06-stage-3.png"),
  "stage-06-4": require("../../../assets/images/sparky/next/stages/06-stage-4.png"),
  "stage-06-5": require("../../../assets/images/sparky/next/stages/06-stage-5.png"),
  "stage-06-6": require("../../../assets/images/sparky/next/stages/06-stage-6.png"),
  "stage-07-1": require("../../../assets/images/sparky/next/stages/07-stage-1.png"),
  "stage-07-2": require("../../../assets/images/sparky/next/stages/07-stage-2.png"),
  "stage-07-3": require("../../../assets/images/sparky/next/stages/07-stage-3.png"),
  "stage-07-4": require("../../../assets/images/sparky/next/stages/07-stage-4.png"),
  "stage-07-5": require("../../../assets/images/sparky/next/stages/07-stage-5.png"),
  "stage-07-6": require("../../../assets/images/sparky/next/stages/07-stage-6.png"),
  "stage-08-1": require("../../../assets/images/sparky/next/stages/08-stage-1.png"),
  "stage-08-2": require("../../../assets/images/sparky/next/stages/08-stage-2.png"),
  "stage-08-3": require("../../../assets/images/sparky/next/stages/08-stage-3.png"),
  "stage-08-4": require("../../../assets/images/sparky/next/stages/08-stage-4.png"),
  "stage-08-5": require("../../../assets/images/sparky/next/stages/08-stage-5.png"),
  "stage-08-6": require("../../../assets/images/sparky/next/stages/08-stage-6.png"),
  "stage-09-1": require("../../../assets/images/sparky/next/stages/09-stage-1.png"),
  "stage-09-2": require("../../../assets/images/sparky/next/stages/09-stage-2.png"),
  "stage-09-3": require("../../../assets/images/sparky/next/stages/09-stage-3.png"),
  "stage-09-4": require("../../../assets/images/sparky/next/stages/09-stage-4.png"),
  "stage-09-5": require("../../../assets/images/sparky/next/stages/09-stage-5.png"),
  "stage-09-6": require("../../../assets/images/sparky/next/stages/09-stage-6.png"),
  "stage-10-1": require("../../../assets/images/sparky/next/stages/10-stage-1.png"),
  "stage-10-2": require("../../../assets/images/sparky/next/stages/10-stage-2.png"),
  "stage-10-3": require("../../../assets/images/sparky/next/stages/10-stage-3.png"),
  "stage-10-4": require("../../../assets/images/sparky/next/stages/10-stage-4.png"),
  "stage-10-5": require("../../../assets/images/sparky/next/stages/10-stage-5.png"),
  "stage-10-6": require("../../../assets/images/sparky/next/stages/10-stage-6.png"),
  "stage-11-1": require("../../../assets/images/sparky/next/stages/11-stage-1.png"),
  "stage-11-2": require("../../../assets/images/sparky/next/stages/11-stage-2.png"),
  "stage-11-3": require("../../../assets/images/sparky/next/stages/11-stage-3.png"),
  "stage-11-4": require("../../../assets/images/sparky/next/stages/11-stage-4.png"),
  "stage-11-5": require("../../../assets/images/sparky/next/stages/11-stage-5.png"),
  "stage-11-6": require("../../../assets/images/sparky/next/stages/11-stage-6.png"),
  "stage-12-1": require("../../../assets/images/sparky/next/stages/12-stage-1.png"),
  "stage-12-2": require("../../../assets/images/sparky/next/stages/12-stage-2.png"),
  "stage-12-3": require("../../../assets/images/sparky/next/stages/12-stage-3.png"),
  "stage-12-4": require("../../../assets/images/sparky/next/stages/12-stage-4.png"),
  "stage-12-5": require("../../../assets/images/sparky/next/stages/12-stage-5.png"),
  "stage-12-6": require("../../../assets/images/sparky/next/stages/12-stage-6.png"),
  // </own-cat-stages>

  "avatar-sparky": require("../../../assets/images/sparky/sparky-avatar.png"),
  "avatar-01": require("../../../assets/images/sparky/next/avatar-01.png"),
  "avatar-02": require("../../../assets/images/sparky/next/avatar-02.png"),
  "avatar-03": require("../../../assets/images/sparky/next/avatar-03.png"),
  "avatar-04": require("../../../assets/images/sparky/next/avatar-04.png"),
  "avatar-05": require("../../../assets/images/sparky/next/avatar-05.png"),
  "avatar-06": require("../../../assets/images/sparky/next/avatar-06.png"),
  "avatar-07": require("../../../assets/images/sparky/next/avatar-07.png"),
  "avatar-08": require("../../../assets/images/sparky/next/avatar-08.png"),
  "avatar-09": require("../../../assets/images/sparky/next/avatar-09.png"),
  "avatar-10": require("../../../assets/images/sparky/next/avatar-10.png"),
  "avatar-11": require("../../../assets/images/sparky/next/avatar-11.png"),
  "avatar-12": require("../../../assets/images/sparky/next/avatar-12.png"),

  "medal-first-step": require("../../../assets/images/sparky/next/medal-first-step.png"),
  "medal-week-fire": require("../../../assets/images/sparky/next/medal-week-fire.png"),
  "medal-month-fire": require("../../../assets/images/sparky/next/medal-month-fire.png"),
  "medal-hundred": require("../../../assets/images/sparky/next/medal-hundred.png"),
  "medal-no-hints": require("../../../assets/images/sparky/next/medal-no-hints.png"),
  "medal-top-student": require("../../../assets/images/sparky/next/medal-top-student.png"),
  "medal-builder": require("../../../assets/images/sparky/next/medal-builder.png"),
  "medal-project-master": require("../../../assets/images/sparky/next/medal-project-master.png"),
  "medal-graduate": require("../../../assets/images/sparky/next/medal-graduate.png"),
  "medal-polyglot": require("../../../assets/images/sparky/next/medal-polyglot.png"),
  "medal-curious": require("../../../assets/images/sparky/next/medal-curious.png"),
  "medal-duelist": require("../../../assets/images/sparky/next/medal-duelist.png"),
  "medal-unbeatable": require("../../../assets/images/sparky/next/medal-unbeatable.png"),
  "medal-league-champion": require("../../../assets/images/sparky/next/medal-league-champion.png"),
  "medal-diamond-league": require("../../../assets/images/sparky/next/medal-diamond-league.png"),
  "medal-friend": require("../../../assets/images/sparky/next/medal-friend.png"),
  "medal-on-air": require("../../../assets/images/sparky/next/medal-on-air.png"),
  "medal-owl": require("../../../assets/images/sparky/next/medal-owl.png"),
  "medal-early-bird": require("../../../assets/images/sparky/next/medal-early-bird.png"),

  "league-1": require("../../../assets/images/sparky/next/league-01-bronze.png"),
  "league-2": require("../../../assets/images/sparky/next/league-02-silver.png"),
  "league-3": require("../../../assets/images/sparky/next/league-03-gold.png"),
  "league-4": require("../../../assets/images/sparky/next/league-04-sapphire.png"),
  "league-5": require("../../../assets/images/sparky/next/league-05-ruby.png"),
  "league-6": require("../../../assets/images/sparky/next/league-06-emerald.png"),
  "league-7": require("../../../assets/images/sparky/next/league-07-amethyst.png"),
  "league-8": require("../../../assets/images/sparky/next/league-08-pearl.png"),
  "league-9": require("../../../assets/images/sparky/next/league-09-obsidian.png"),
  "league-10": require("../../../assets/images/sparky/next/league-10-diamond.png"),

  "archetype-explorer": require("../../../assets/images/sparky/next/archetype-explorer.png"),
  "archetype-builder": require("../../../assets/images/sparky/next/archetype-builder.png"),
  "archetype-creator": require("../../../assets/images/sparky/next/archetype-creator.png"),
  "archetype-analyst": require("../../../assets/images/sparky/next/archetype-analyst.png"),

  "role-student": require("../../../assets/images/sparky/next/role-student.png"),
  "role-parent": require("../../../assets/images/sparky/next/role-parent.png"),
} satisfies Record<string, ImageSourcePropType>;

export type ArtId = keyof typeof ART;

/**
 * The student's own cat at a growth stage (1–6): every avatar has its own six stages
 * (art/sparky/next/stages/<avatar>-stage-<n>.png); the default avatar is Sparky himself.
 */
export function stageArt(stage: number, avatar?: string | null): ArtId {
  const own = `stage-${avatar}-${stage}`;
  return (avatar && own in ART ? own : `stage-${stage}`) as ArtId;
}

interface ArtImageProps {
  id: ArtId;
  size: number;
  /** A gray silhouette, for medals and leagues that are not reached yet. */
  muted?: boolean;
  label?: string;
  style?: StyleProp<ViewStyle>;
}

export function ArtImage({ id, size, muted = false, label, style }: ArtImageProps) {
  return (
    <View style={[{ width: size, height: size }, muted && { opacity: 0.45 }, style]}>
      <Image
        source={ART[id]}
        style={[{ width: size, height: size }, muted && { tintColor: "#BDB4A6" }]}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
        accessible={Boolean(label)}
        accessibilityLabel={label}
      />
    </View>
  );
}
