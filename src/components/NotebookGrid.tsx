import { useId } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import Svg, { Defs, Path, Pattern, Rect } from "react-native-svg";

import { colors, GRID } from "@/constants/theme";

interface NotebookGridProps {
  /** Cell size in pt (a notebook cell is 5 mm). */
  cell?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Grid paper («тетрадь в клетку») behind hub screens. Fills its parent; put it first inside a
 * view (or a ScrollView's content) so it scrolls with the page like real paper.
 */
export function NotebookGrid({ cell = GRID, color = colors.grid, style }: NotebookGridProps) {
  const id = `grid-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <View style={[StyleSheet.absoluteFill, styles.wrap, style]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width={cell} height={cell} patternUnits="userSpaceOnUse">
            <Path d={`M ${cell} 0 L 0 0 0 ${cell}`} fill="none" stroke={color} strokeWidth={1} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    pointerEvents: "none",
    overflow: "hidden",
  },
});
