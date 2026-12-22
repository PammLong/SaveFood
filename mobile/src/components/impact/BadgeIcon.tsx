import type { LucideIcon } from 'lucide-react-native';
import { Award, Cloud, Flame, Gift, Heart, Leaf, Lock, ShoppingBag, Star, Store, Trophy, Users } from 'lucide-react-native';
import { colors } from '@/theme';

const ICONS: Record<string, LucideIcon> = {
  leaf: Leaf,
  bag: ShoppingBag,
  trophy: Trophy,
  co2: Cloud,
  'hand-heart': Heart,
  star: Star,
  flame: Flame,
  users: Users,
  award: Award,
  gift: Gift,
  store: Store,
};

export function BadgeIcon({ name, locked = false, size = 24, color }: { name: string; locked?: boolean; size?: number; color?: string }) {
  const Icon = locked ? Lock : ICONS[name] ?? Award;
  return <Icon size={size} color={color ?? (locked ? colors.textTertiary : colors.primary500)} strokeWidth={2} />;
}
