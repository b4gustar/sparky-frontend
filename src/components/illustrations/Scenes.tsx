import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from "react-native-svg";

import { fonts } from "@/constants/theme";
import type { MascotAccessory } from "@/data/shop";

import { Mascot } from "./Mascot";
import { Sparkle } from "./Rewards";

function CodeScreen({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const bar = (bx: number, by: number, bw: number, color: string) => (
    <Rect x={x + bx} y={y + by} width={bw} height={6} rx={3} fill={color} />
  );
  return (
    <G>
      <Rect x={x} y={y} width={w} height={h} rx={9} fill="#1B1D24" stroke="#FFFFFF" strokeOpacity={0.25} strokeWidth={3} />
      <Circle cx={x + 12} cy={y + 11} r={2.6} fill="#FF5F57" />
      <Circle cx={x + 20} cy={y + 11} r={2.6} fill="#FEBC2E" />
      <Circle cx={x + 28} cy={y + 11} r={2.6} fill="#28C840" />
      {bar(10, 22, 28, "#C792EA")}
      {bar(42, 22, 36, "#82AAFF")}
      {bar(18, 34, 44, "#C3E88D")}
      {bar(66, 34, 16, "#F78C6C")}
      {bar(18, 46, 24, "#FFCB6B")}
      {bar(46, 46, 30, "#89DDFF")}
      {bar(10, 58, 20, "#C792EA")}
    </G>
  );
}

function Chip({ x, y, rotate, label, color, textColor, width = 40 }: {
  x: number;
  y: number;
  rotate: number;
  label: string;
  color: string;
  textColor: string;
  width?: number;
}) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <Rect width={width} height={26} rx={8} fill={color} />
      <SvgText
        x={width / 2}
        y={18}
        fontFamily={fonts.monoBold}
        fontWeight="700"
        fontSize={13}
        textAnchor="middle"
        fill={textColor}
      >
        {label}
      </SvgText>
    </G>
  );
}

/** Laptop with code — used on the dark "Next lesson" card. */
export function LaptopScene({ width = 140 }: { width?: number }) {
  return (
    <Svg width={width} height={width * (130 / 140)} viewBox="0 0 140 130">
      <Circle cx={112} cy={30} r={16} fill="#FFFFFF" fillOpacity={0.14} />
      <CodeScreen x={18} y={38} w={104} h={72} />
      <Path d="M6 112 L134 112 L126 124 Q125 126 122 126 L18 126 Q15 126 14 124 Z" fill="#FFE7C7" />
      <Rect x={56} y={112} width={28} height={4} rx={2} fill="#FFCF8F" />
      <Chip x={94} y={4} rotate={12} label="</>" color="#FFCB00" textColor="#15171D" />
      <Chip x={2} y={18} rotate={-10} label="{ }" color="#21C16B" textColor="#FFFFFF" width={32} />
      <Sparkle x={128} y={74} r={6} color="#FFE27A" />
    </Svg>
  );
}

/** Wide hero for the Learn tab: Sparky next to a laptop in a warm, sunny world. */
export function LearnHero({ height = 170, accessory = null }: { height?: number; accessory?: MascotAccessory | null }) {
  return (
    <View style={{ height }}>
      <LearnHeroBackground height={height} />
      <Mascot size={height * 0.92} skin={accessory} style={[styles.heroMascot, { right: height * 0.02 }]} />
    </View>
  );
}

function LearnHeroBackground({ height }: { height: number }) {
  return (
    <Svg width="100%" height={height} viewBox="0 0 340 170" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id="kHeroSky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFF0DB" />
          <Stop offset="1" stopColor="#FFFAF2" />
        </LinearGradient>
      </Defs>
      <Rect width={340} height={170} fill="url(#kHeroSky)" />
      <Circle cx={292} cy={36} r={20} fill="#FFFFFF" opacity={0.8} />
      <Circle cx={40} cy={30} r={10} fill="#FFFFFF" opacity={0.7} />
      <Path d="M0 132 Q70 106 150 124 Q240 144 340 116 L340 170 L0 170 Z" fill="#FFE0B8" />
      <Path d="M0 150 Q90 132 180 148 Q260 160 340 142 L340 170 L0 170 Z" fill="#FFD29C" />
      <G transform="translate(36 44)">
        <CodeScreen x={0} y={0} w={120} h={80} />
        <Path d="M-12 82 L132 82 L124 94 Q123 96 120 96 L0 96 Q-3 96 -4 94 Z" fill="#FFFFFF" />
      </G>
      <Chip x={170} y={30} rotate={-8} label="</>" color="#FFCB00" textColor="#15171D" />
      <Chip x={14} y={96} rotate={10} label="{ }" color="#21C16B" textColor="#FFFFFF" width={32} />
      <Sparkle x={176} y={96} r={7} color="#FFB800" />
      <Sparkle x={320} y={80} r={5} color="#FFB800" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  heroMascot: {
    position: "absolute",
    bottom: 0,
  },
});

/** Decorative strip for the bottom of the course selection screen. */
export function CodeHills({ height = 110 }: { height?: number }) {
  return (
    <Svg width="100%" height={height} viewBox="0 0 360 110" preserveAspectRatio="xMidYMax slice">
      <Path d="M0 70 Q90 40 180 62 Q270 84 360 52 L360 110 L0 110 Z" fill="#FFEBD1" />
      <Path d="M0 92 Q100 70 200 88 Q290 104 360 84 L360 110 L0 110 Z" fill="#FFDDB0" />
      <Chip x={34} y={36} rotate={-12} label="Py" color="#3776AB" textColor="#FFD43B" width={34} />
      <Chip x={112} y={18} rotate={8} label="JS" color="#F7DF1E" textColor="#1F1F1F" width={34} />
      <Chip x={198} y={34} rotate={-6} label="</>" color="#E34F26" textColor="#FFFFFF" />
      <Chip x={282} y={16} rotate={10} label="Lua" color="#000080" textColor="#FFFFFF" width={40} />
      <Sparkle x={160} y={62} r={6} color="#FFB800" />
      <Sparkle x={330} y={64} r={5} color="#FFB800" />
      <Sparkle x={16} y={22} r={4} color="#FFC57A" />
    </Svg>
  );
}
