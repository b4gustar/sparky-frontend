// Sparky design system — «Тетрадь Sparky».
// The app is Sparky's school notebook: grid paper («в клетку») under the hub screens, and
// everything you can press is a sticker drawn with the same dark-brown ink as the cat art,
// sitting on a solid ink lip. Brand orange (#FF8A00) with warm neutrals; ballpoint blue is the
// second colour; Unbounded is the display face (titles, numbers), Nunito the text face.

export const colors = {
  // Brand
  primary: "#FF8A00",
  primaryDeep: "#F06E00",
  /** Orange for text and small icons on light backgrounds (readable contrast). */
  primaryDark: "#B05400",
  primarySoft: "#FFE8CC",
  primaryTint: "#FFF5E8",
  primaryBorder: "#FFC98A",
  /** Text and icons placed on orange fills. */
  onPrimary: "#2B1D14",
  /** Ballpoint-pen blue: the second colour (info, links, mentor notes, projects). */
  blue: "#2F5BD3",
  blueSoft: "#E6EDFC",
  green: "#17A85A",
  greenSoft: "#E1F6EA",

  // Semantic
  success: "#17A85A",
  warning: "#FFCB00",
  streak: "#F25C05",
  streakSoft: "#FFEEDD",
  /** Teacher's red pen. */
  error: "#E5484D",
  errorSoft: "#FDECEC",
  info: "#2F5BD3",
  xp: "#B87B00",

  // Ink and paper
  /** The cat's outline colour: text, outlines and lips of stickers. */
  ink: "#2B1D14",
  /** Notebook paper: the screen background. */
  paper: "#FFFCF7",
  /** Notebook grid lines. */
  grid: "#DFE8F6",

  // Neutrals (warm)
  text: "#2B1D14",
  textSecondary: "#6E5F52",
  textMuted: "#A69886",
  border: "#EADFCF",
  surface: "#F6EFE4",
  background: "#FFFCF7",
  white: "#FFFFFF",
  dark: "#2B1D14",
  darkSoft: "#46342A",
  overlay: "rgba(43, 29, 20, 0.5)",
} as const;

// Dark "editor" palette for code blocks: warm graphite with warm accents.
export const codeColors = {
  background: "#211A16",
  header: "#2E2520",
  gutter: "#6B5F57",
  plain: "#F1EAE2",
  keyword: "#FF9D5C",
  string: "#C3E88D",
  number: "#F78C6C",
  comment: "#857A71",
  func: "#82AAFF",
  builtin: "#FFCB6B",
  tag: "#F07178",
  attr: "#FFCB6B",
  punct: "#89DDFF",
  blank: "#3F3530",
} as const;

export const fonts = {
  regular: "Nunito-Regular",
  medium: "Nunito-Medium",
  semibold: "Nunito-SemiBold",
  bold: "Nunito-Bold",
  extrabold: "Nunito-ExtraBold",
  black: "Nunito-Black",
  /** Display face (Unbounded): titles and numbers. Wide — keep display text short. */
  displayMedium: "Unbounded-Medium",
  displaySemibold: "Unbounded-SemiBold",
  displayBold: "Unbounded-Bold",
  displayBlack: "Unbounded-ExtraBold",
  mono: "JetBrainsMono-Regular",
  monoBold: "JetBrainsMono-Bold",
} as const;

export type FontWeightName = keyof typeof fonts;

// Type scale. h1–h3 and `display` use Unbounded; h4 and below use Nunito.
export const typography = {
  display: { fontFamily: fonts.displayBold, fontSize: 34, lineHeight: 40, letterSpacing: -0.6 },
  h1: { fontFamily: fonts.displayBold, fontSize: 26, lineHeight: 32, letterSpacing: -0.4 },
  h2: { fontFamily: fonts.displaySemibold, fontSize: 21, lineHeight: 27, letterSpacing: -0.3 },
  h3: { fontFamily: fonts.displaySemibold, fontSize: 17, lineHeight: 23, letterSpacing: -0.2 },
  h4: { fontFamily: fonts.extrabold, fontSize: 16, lineHeight: 22 },
  bodyLg: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 25 },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21 },
  bodySm: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19 },
  caption: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16 },
} as const;

export type TypographyVariant = keyof typeof typography;

/** Variants set in the display face; a `weight` on them picks the Unbounded weight. */
export const DISPLAY_VARIANTS: readonly TypographyVariant[] = ["display", "h1", "h2", "h3"];

export const radius = {
  sm: 10,
  md: 14,
  lg: 16,
  xl: 20,
  xxl: 24,
  pill: 999,
} as const;

// No blurry grey shadows: content sheets sit on a solid lip of their border colour; only
// floating layers (dialogs, sheets, toasts) get a real shadow.
export const shadows = {
  soft: { boxShadow: "0px 2px 0px #EADFCF" },
  card: { boxShadow: "0px 3px 0px #EADFCF" },
  raised: { boxShadow: "0px 14px 32px rgba(43, 29, 20, 0.2)" },
  primary: { boxShadow: "0px 4px 0px #2B1D14" },
} as const;

// Stickers (Claymorphism lip, drawn in ink): an outline and a solid lip under the shape give
// buttons, path nodes and chips a toy-like thickness; pressing moves the face down onto the lip.
export const clay = {
  lip: 4,
  /** Outline width of stickers. */
  outline: 2,
  /** Darker shade of each fill, for lips of shapes without an ink outline. */
  lipColor: {
    [colors.primary]: "#D46F00",
    [colors.primarySoft]: "#F2CFA2",
    [colors.white]: "#E3D7C6",
    [colors.success]: "#0F7F43",
    [colors.error]: "#B8363A",
    [colors.blue]: "#1F3F99",
    [colors.dark]: "#000000",
    [colors.surface]: "#E3D7C6",
  } as Record<string, string>,
  card: { boxShadow: "0px 3px 0px #EADFCF" },
} as const;

export const lipOf = (fill: string) => clay.lipColor[fill] ?? "rgba(43, 29, 20, 0.22)";

/** Ink sticker: outline + solid lip in ink. Spread into a style; `lip` 0 when pressed/disabled. */
export const sticker = (lip: number = clay.lip) => ({
  borderWidth: clay.outline,
  borderColor: colors.ink,
  boxShadow: `0px ${lip}px 0px ${colors.ink}`,
});

/** Content sheet: white paper with a warm border and a flat lip (no blur). */
export const sheet = {
  backgroundColor: colors.white,
  borderWidth: 1.5,
  borderColor: colors.border,
  boxShadow: `0px 3px 0px ${colors.border}`,
} as const;

/** Notebook grid cell (5 mm on a real notebook). */
export const GRID = 22;
