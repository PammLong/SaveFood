import { Search } from 'lucide-react-native';
import { Button, Illustration, Text } from '@/components/ui';
import { colors } from '@/theme';
import { View } from 'react-native';

export function EmptyResults({
  query,
  radiusKm,
  itemLabel = 'túi bất ngờ',
  onExpand,
  onClear,
}: {
  query?: string;
  radiusKm: number;
  itemLabel?: string;
  onExpand: () => void;
  onClear: () => void;
}) {
  return (
    <View style={{ flex: 1, minHeight: 470, alignItems: 'center', justifyContent: 'center', gap: 16, paddingVertical: 24 }}>
      <Illustration icon={Search} size={180} />
      <Text variant="h2" center>Không tìm thấy kết quả</Text>
      <Text variant="body" color={colors.textSecondary} center>
        {query ? `Chưa có ${itemLabel} nào khớp với “${query}”` : 'Chưa có kết quả phù hợp'} trong bán kính {radiusKm} km. Thử từ khóa khác hoặc mở rộng khoảng cách nhé.
      </Text>
      <View style={{ flex: 1, minHeight: 16 }} />
      <Button label="Mở rộng bán kính lên 5 km" onPress={onExpand} />
      <Button label="Xóa bộ lọc" variant="secondary" onPress={onClear} />
    </View>
  );
}
