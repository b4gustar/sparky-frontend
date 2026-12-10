import { Image, ImageSourcePropType, StyleProp, View, ViewStyle } from "react-native";

import type { MascotAccessory } from "@/data/shop";
import { tr } from "@/i18n/ui";

// Sparky — the app's cat: mascot and AI mentor. Each pose is a transparent square PNG in
// assets/images/sparky/; replace a file with new art under the same name and the app picks it up.

export type MascotPose =
  | "happy"
  | "wave"
  | "cheer"
  | "think"
  | "wow"
  | "support"
  | "sad"
  | "sleep"
  | "wink"
  | "laptop"
  | "coin"
  | "telegram"
  | "avatar"
  | "notebook"
  | "box"
  | "map"
  | "diploma"
  | "point";

const POSES: Record<MascotPose, ImageSourcePropType> = {
  happy: require("../../../assets/images/sparky/sparky-happy.png"),
  wave: require("../../../assets/images/sparky/sparky-wave.png"),
  cheer: require("../../../assets/images/sparky/sparky-cheer.png"),
  think: require("../../../assets/images/sparky/sparky-think.png"),
  wow: require("../../../assets/images/sparky/sparky-wow.png"),
  support: require("../../../assets/images/sparky/sparky-support.png"),
  sad: require("../../../assets/images/sparky/sparky-sad.png"),
  sleep: require("../../../assets/images/sparky/sparky-sleep.png"),
  wink: require("../../../assets/images/sparky/sparky-wink.png"),
  laptop: require("../../../assets/images/sparky/sparky-laptop.png"),
  coin: require("../../../assets/images/sparky/sparky-coin.png"),
  telegram: require("../../../assets/images/sparky/sparky-telegram.png"),
  avatar: require("../../../assets/images/sparky/sparky-avatar.png"),
  notebook: require("../../../assets/images/sparky/sparky-notebook.png"),
  box: require("../../../assets/images/sparky/sparky-box.png"),
  map: require("../../../assets/images/sparky/sparky-map.png"),
  diploma: require("../../../assets/images/sparky/sparky-diploma.png"),
  point: require("../../../assets/images/sparky/sparky-point.png"),
};

/** Shop skins: Sparky in the happy pose wearing the item. */
const SKINS: Record<MascotAccessory, ImageSourcePropType> = {
  glasses: require("../../../assets/images/sparky/sparky-skin-shades.png"),
  cap: require("../../../assets/images/sparky/sparky-skin-cap.png"),
  crown: require("../../../assets/images/sparky/sparky-skin-crown.png"),
  badge: require("../../../assets/images/sparky/sparky-skin-badge.png"),
};

interface MascotProps {
  size?: number;
  pose?: MascotPose;
  /** Mirror the art (e.g. so the pointing cat points the other way). */
  flip?: boolean;
  /** The equipped shop skin; shown instead of the happy pose. */
  skin?: MascotAccessory | null;
  style?: StyleProp<ViewStyle>;
}

export function Mascot({ size = 120, pose = "happy", skin = null, flip = false, style }: MascotProps) {
  const source = skin && pose === "happy" ? SKINS[skin] : POSES[pose];
  return (
    <View style={[{ width: size, height: size }, style]}>
      <Image
        source={source}
        style={{ width: size, height: size, transform: flip ? [{ scaleX: -1 }] : undefined }}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
        accessibilityLabel={tr("Кот Sparky")}
      />
    </View>
  );
}
