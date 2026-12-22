import { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Clock3, Leaf, Search, ShoppingBag, Utensils, X } from 'lucide-react-native';
import { Chip, IconButton, Input, Row, Screen, Text } from '@/components/ui';
import { colors, radius } from '@/theme';
import { clearRecentSearches, loadRecentSearches, rememberSearch, removeRecentSearch } from '@/utils/searchHistory';
import { useExplore } from '@/context/explore';

const POPULAR_SEARCHES = ['Bánh croissant', 'Mì Quảng', 'Sushi', 'Trà sữa', 'Salad', 'Bánh mặn', 'Bánh kem'];
const CATEGORIES = [
  { label: 'Bánh mì', icon: ShoppingBag },
  { label: 'Cơm', icon: Utensils },
  { label: 'Bánh ngọt', icon: ShoppingBag },
  { label: 'Rau củ', icon: Leaf },
];

export default function BuyerSearch() {
  const [term, setTerm] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const { filters, setFilters } = useExplore();

  useEffect(() => {
    loadRecentSearches()
      .then(setRecentSearches)
      .catch((error: unknown) => Alert.alert('Không thể tải lịch sử tìm kiếm', error instanceof Error ? error.message : 'Đã có lỗi xảy ra'));
  }, []);

  const submit = async (value: string) => {
    const query = value.trim();
    if (!query) return;
    try {
      setRecentSearches(await rememberSearch(query));
    } catch (error) {
      Alert.alert('Không thể lưu tìm kiếm', error instanceof Error ? error.message : 'Đã có lỗi xảy ra');
    }
    setFilters({ ...filters, category: undefined });
    router.push({ pathname: '/buyer/search-results', params: { q: query } });
  };

  const selectCategory = async (category: string) => {
    try {
      setRecentSearches(await rememberSearch(category));
    } catch (error) {
      Alert.alert('Không thể lưu tìm kiếm', error instanceof Error ? error.message : 'Đã có lỗi xảy ra');
    }
    setFilters({ ...filters, category });
    router.push({ pathname: '/buyer/search-results', params: { q: category, category } });
  };

  const deleteRecent = async (value: string) => {
    try {
      setRecentSearches(await removeRecentSearch(value));
    } catch (error) {
      Alert.alert('Không thể xóa lịch sử tìm kiếm', error instanceof Error ? error.message : 'Đã có lỗi xảy ra');
    }
  };

  const clearRecent = async () => {
    try {
      await clearRecentSearches();
      setRecentSearches([]);
    } catch (error) {
      Alert.alert('Không thể xóa lịch sử tìm kiếm', error instanceof Error ? error.message : 'Đã có lỗi xảy ra');
    }
  };

  return (
    <Screen scroll contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 20 }}>
      <Row gap={8}>
        <IconButton icon={ArrowLeft} onPress={() => router.back()} />
        <View style={{ flex: 1 }}>
          <Input
            value={term}
            onChangeText={setTerm}
            placeholder="Bạn muốn tìm gì hôm nay?"
            autoCapitalize="none"
            returnKeyType="search"
            onSubmitEditing={() => submit(term)}
            left={<Search size={20} color={colors.textTertiary} />}
          />
        </View>
      </Row>

      <View style={{ gap: 10 }}>
        <Row between>
          <Text variant="h3">Tìm kiếm gần đây</Text>
          {recentSearches.length > 0 ? (
            <Pressable onPress={clearRecent} hitSlop={8}>
              <Text variant="bodySMedium" color={colors.primary500}>Xóa tất cả</Text>
            </Pressable>
          ) : null}
        </Row>
        {recentSearches.length > 0 ? (
          <View style={{ gap: 4 }}>
            {recentSearches.map((item) => (
              <Row key={item} gap={10} style={{ minHeight: 34 }}>
                <Pressable
                  onPress={() => submit(item)}
                  style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 }}
                >
                  <Clock3 size={18} color={colors.textTertiary} />
                  <Text variant="body" style={{ flex: 1 }}>{item}</Text>
                </Pressable>
                <IconButton icon={X} size={18} color={colors.textTertiary} onPress={() => deleteRecent(item)} />
              </Row>
            ))}
          </View>
        ) : (
          <Text variant="bodyS" color={colors.textSecondary}>Tìm kiếm bạn thực hiện sẽ xuất hiện tại đây.</Text>
        )}
      </View>

      <View style={{ gap: 12 }}>
        <Text variant="h3">Tìm kiếm phổ biến</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {POPULAR_SEARCHES.map((item) => (
            <Chip key={item} label={item} onPress={() => submit(item)} />
          ))}
        </View>
      </View>

      <View style={{ gap: 12 }}>
        <Row between>
          <Text variant="h3">Danh mục</Text>
          <Pressable onPress={() => router.push('/buyer/categories')} hitSlop={8}>
            <Text variant="captionMedium" color={colors.primary500}>Xem tất cả</Text>
          </Pressable>
        </Row>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          {CATEGORIES.map(({ label, icon: Icon }) => (
            <Pressable key={label} onPress={() => selectCategory(label)} style={{ width: 78, alignItems: 'center', gap: 6 }}>
              <View style={{ width: 56, height: 56, borderRadius: radius.pill, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={22} color={colors.primary500} />
              </View>
              <Text variant="caption" center>{label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </Screen>
  );
}
