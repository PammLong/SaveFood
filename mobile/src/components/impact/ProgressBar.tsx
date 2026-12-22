import { View } from 'react-native';
import { colors, radius } from '@/theme';

export function ProgressBar({ value, goal, color = colors.primary500 }: { value: number; goal: number; color?: string }) {
  const progress = goal > 0 ? Math.min(100, Math.max(0, (value / goal) * 100)) : 0;
  return (
    <View style={{ height: 8, borderRadius: radius.pill, backgroundColor: colors.border, overflow: 'hidden' }}>
      <View style={{ width: `${progress}%`, height: '100%', borderRadius: radius.pill, backgroundColor: color }} />
    </View>
  );
}
