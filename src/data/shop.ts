// The Спарки shop: skins for Sparky, profile frames, boosts, and real prizes
// that students pick up in Sparky centers. Money withdrawal lives on its own screen.

export type ShopCategory = "kursik" | "boost" | "gift";
export type MascotAccessory = "glasses" | "cap" | "crown" | "badge";
export type AvatarFrame = "gold" | "neon";

export type ShopEffect =
  | { type: "accessory"; accessory: MascotAccessory }
  | { type: "frame"; frame: AvatarFrame }
  | { type: "freeze" }
  | { type: "gift" };

export interface ShopItem {
  id: string;
  category: ShopCategory;
  title: string;
  description: string;
  price: number;
  emoji: string;
  effect: ShopEffect;
}

export const SHOP_CATEGORIES: { id: ShopCategory; label: string }[] = [
  { id: "kursik", label: "Для Sparky" },
  { id: "boost", label: "Бонусы" },
  { id: "gift", label: "Призы" },
];

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: "acc-glasses",
    category: "kursik",
    title: "Тёмные очки",
    description: "Sparky в тёмных очках — как настоящий хакер",
    price: 400,
    emoji: "🕶️",
    effect: { type: "accessory", accessory: "glasses" },
  },
  {
    id: "acc-badge",
    category: "kursik",
    title: "Значок </>",
    description: "Значок </> на худи Sparky",
    price: 300,
    emoji: "📛",
    effect: { type: "accessory", accessory: "badge" },
  },
  {
    id: "acc-cap",
    category: "kursik",
    title: "Кепка Sparky",
    description: "Фирменная оранжевая кепка",
    price: 700,
    emoji: "🧢",
    effect: { type: "accessory", accessory: "cap" },
  },
  {
    id: "acc-crown",
    category: "kursik",
    title: "Корона чемпиона",
    description: "Для тех, кто не пропускает уроки",
    price: 2000,
    emoji: "👑",
    effect: { type: "accessory", accessory: "crown" },
  },
  {
    id: "freeze",
    category: "boost",
    title: "Заморозка серии",
    description: "Сохранит серию, если пропустишь один день",
    price: 300,
    emoji: "🧊",
    effect: { type: "freeze" },
  },
  {
    id: "frame-gold",
    category: "boost",
    title: "Золотая рамка",
    description: "Рамка для аватара в профиле",
    price: 800,
    emoji: "🟡",
    effect: { type: "frame", frame: "gold" },
  },
  {
    id: "frame-neon",
    category: "boost",
    title: "Неоновая рамка",
    description: "Светящаяся рамка для аватара",
    price: 1200,
    emoji: "💠",
    effect: { type: "frame", frame: "neon" },
  },
  {
    id: "gift-stickers",
    category: "gift",
    title: "Стикерпак Sparky",
    description: "Заберёшь в любом из 5 центров Sparky в Астане",
    price: 1000,
    emoji: "🏷️",
    effect: { type: "gift" },
  },
  {
    id: "gift-hackathon",
    category: "gift",
    title: "Билет на хакатон",
    description: "Детский хакатон Sparky: команда, проект за выходные, призы",
    price: 2500,
    emoji: "🎟️",
    effect: { type: "gift" },
  },
  {
    id: "gift-intensive",
    category: "gift",
    title: "−50% на интенсив",
    description: "Скидка на интенсив в офлайн-центре Sparky",
    price: 3000,
    emoji: "🎓",
    effect: { type: "gift" },
  },
  {
    id: "gift-tshirt",
    category: "gift",
    title: "Футболка Sparky",
    description: "Мерч школы — выберешь размер в центре",
    price: 4500,
    emoji: "👕",
    effect: { type: "gift" },
  },
];

export function getShopItem(id: string): ShopItem | undefined {
  return SHOP_ITEMS.find((item) => item.id === id);
}

/** Items that are bought once and then equipped (the rest can be bought again). */
export function isCollectible(item: ShopItem): boolean {
  return item.effect.type === "accessory" || item.effect.type === "frame";
}
