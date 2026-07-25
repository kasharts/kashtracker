import {
  Briefcase,
  Palette,
  PiggyBank,
  UtensilsCrossed,
  Car,
  Receipt,
  Smartphone,
  MoreHorizontal,
  Home,
  Heart,
  Gift,
  BookOpen,
  Plane,
  ShoppingBag,
  Coffee,
  Dumbbell,
  Wifi,
  GraduationCap,
  Wallet,
  type LucideIcon,
} from "lucide-react";

// Curated set of icons users can assign to a category. Keys are stored on
// the category row (categories.icon) so they survive independent of the
// lucide-react version.
export const ICON_MAP: Record<string, LucideIcon> = {
  Briefcase,
  Palette,
  PiggyBank,
  UtensilsCrossed,
  Car,
  Receipt,
  Smartphone,
  MoreHorizontal,
  Home,
  Heart,
  Gift,
  BookOpen,
  Plane,
  ShoppingBag,
  Coffee,
  Dumbbell,
  Wifi,
  GraduationCap,
  Wallet,
};

export const ICON_OPTIONS = Object.keys(ICON_MAP);

export function getIcon(name: string): LucideIcon {
  return ICON_MAP[name] ?? MoreHorizontal;
}

// Curated color swatches for the category color picker — a mix of the
// brand palette plus a few extra hues so custom categories stay visually
// distinct from "Business" (indigo) and the income/expense defaults.
export const COLOR_OPTIONS = [
  "#2FA98C", // income green
  "#E1553F", // expense red/coral
  "#5B6EE8", // business indigo
  "#E0A62E", // gold
  "#8A5CF6", // violet
  "#EC4899", // pink
  "#0EA5E9", // sky
  "#F59E0B", // amber
  "#10B981", // emerald
  "#6B7280", // slate
];
