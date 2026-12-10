import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";

const Sparkle = ({ x, y, r, color = "#FFCB00" }: { x: number; y: number; r: number; color?: string }) => (
  <Path
    d={`M${x} ${y - r} L${x + r * 0.28} ${y - r * 0.28} L${x + r} ${y} L${x + r * 0.28} ${y + r * 0.28} L${x} ${y + r} L${x - r * 0.28} ${y + r * 0.28} L${x - r} ${y} L${x - r * 0.28} ${y - r * 0.28} Z`}
    fill={color}
  />
);

export { Sparkle };

/** Treasure chest for the daily goal card. */
export function TreasureChest({ size = 80, open = false }: { size?: number; open?: boolean }) {
  return (
    <Svg width={size} height={size * (100 / 120)} viewBox="0 0 120 100">
      <Ellipse cx={60} cy={94} rx={44} ry={5} fill="#0D132B" opacity={0.08} />
      {open && <Ellipse cx={60} cy={30} rx={38} ry={16} fill="#FFE27A" opacity={0.7} />}
      <Rect x={14} y={46} width={92} height={44} rx={8} fill="#B8662C" stroke="#7A3E14" strokeWidth={3} />
      {open ? (
        <G>
          <Path d="M22 46 Q24 30 44 34 Q52 22 66 30 Q80 22 90 34 Q100 32 98 46 Z" fill="#FFCB00" stroke="#B9800F" strokeWidth={2.5} />
          <Circle cx={46} cy={38} r={5} fill="#FFE27A" stroke="#B9800F" strokeWidth={2} />
          <Circle cx={72} cy={36} r={5} fill="#FFE27A" stroke="#B9800F" strokeWidth={2} />
        </G>
      ) : (
        <G>
          <Path
            d="M14 52 L14 38 Q14 16 60 16 Q106 16 106 38 L106 52 Z"
            fill="#D2843D"
            stroke="#7A3E14"
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <Path d="M20 34 Q30 22 52 20" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={4} fill="none" strokeLinecap="round" />
          <Rect x={26} y={18} width={10} height={36} rx={2} fill="#F5B82E" stroke="#B9800F" strokeWidth={2.5} />
          <Rect x={84} y={18} width={10} height={36} rx={2} fill="#F5B82E" stroke="#B9800F" strokeWidth={2.5} />
        </G>
      )}
      <Rect x={26} y={50} width={10} height={40} rx={2} fill="#F5B82E" stroke="#B9800F" strokeWidth={2.5} />
      <Rect x={84} y={50} width={10} height={40} rx={2} fill="#F5B82E" stroke="#B9800F" strokeWidth={2.5} />
      <Rect x={14} y={50} width={92} height={7} fill="#F5B82E" stroke="#B9800F" strokeWidth={2.5} />
      <Rect x={50} y={44} width={20} height={24} rx={5} fill="#FFD45C" stroke="#B9800F" strokeWidth={2.5} />
      <Circle cx={60} cy={54} r={3.2} fill="#7A3E14" />
      <Rect x={58.6} y={55} width={2.8} height={7} rx={1.4} fill="#7A3E14" />
      <Sparkle x={106} y={12} r={8} />
      <Sparkle x={14} y={10} r={5.5} />
    </Svg>
  );
}

/** Streak flame icon. */
export function Flame({ size = 22, muted = false }: { size?: number; muted?: boolean }) {
  const id = muted ? "kFlameMuted" : "kFlame";
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={muted ? "#D1D5DB" : "#FFB443"} />
          <Stop offset="1" stopColor={muted ? "#9CA3AF" : "#FF6A00"} />
        </LinearGradient>
      </Defs>
      <Path
        d="M16 2 C16 2 6 11 6 19 C6 25 10.5 30 16 30 C21.5 30 26 25 26 19 C26 14 23 10 21 8 C20.5 11 19 13 17 14 C18 9 17 5 16 2 Z"
        fill={`url(#${id})`}
      />
      <Path
        d="M16 15.5 C16 15.5 11.5 19.8 11.5 23.3 C11.5 26.4 13.6 28.5 16 28.5 C18.4 28.5 20.5 26.4 20.5 23.3 C20.5 20.3 18 18 16 15.5 Z"
        fill={muted ? "#F3F4F6" : "#FFE27A"}
      />
    </Svg>
  );
}

/** XP bolt icon. */
export function Bolt({ size = 20, color = "#FFB800" }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M13.5 2 L4.5 13.5 H11 L10 22 L19.5 10 H13 Z" fill={color} stroke="#E09B00" strokeWidth={1.2} strokeLinejoin="round" />
    </Svg>
  );
}

/** Спарк — the in-app currency: an orange coin with a spark. */
export function SparkCoin({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Defs>
        <LinearGradient id="kSparkCoin" x1="0" y1="0" x2="0.6" y2="1">
          <Stop offset="0" stopColor="#FFC45C" />
          <Stop offset="1" stopColor="#FF7A00" />
        </LinearGradient>
      </Defs>
      <Circle cx={16} cy={16} r={14.5} fill="url(#kSparkCoin)" stroke="#B34E00" strokeWidth={1.6} />
      <Circle cx={16} cy={16} r={10.8} fill="none" stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={1.2} />
      <Path d="M16 7.5 L18.1 13.9 L24.5 16 L18.1 18.1 L16 24.5 L13.9 18.1 L7.5 16 L13.9 13.9 Z" fill="#FFFFFF" />
    </Svg>
  );
}
