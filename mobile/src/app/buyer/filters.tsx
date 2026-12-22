import { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Bag } from '@/api/types';
import { Button, Chip, IconButton, Row, Text, Toggle } from '@/components/ui';
import { useExplore, type ExploreFilters } from '@/context/explore';
import { useLocation } from '@/context/location';
import { colors, radius } from '@/theme';
import { isStoreOpenNow } from '@/utils/store';

const CATEGORIES = ['Bánh mì', 'Bánh ngọt', 'Cơm', 'Rau củ', 'Đồ chay'];
const WINDOWS = [
  { label: 'Sáng', value: 'morning' },
  { label: 'Trưa', value: 'noon' },
  { label: 'Chiều', value: 'afternoon' },
  { label: 'Tối', value: 'evening' },
];

export default function BuyerFilters() {
  const { filters, setFilters } = useExplore();
  const [draft, setDraft] = useState<ExploreFilters>(filters);
  const [trackWidth, setTrackWidth] = useState(0);
  const { location } = useLocation();
  const preview = useQuery({
    queryKey: ['buyer-filter-preview', draft, location.lat, location.lng],
    queryFn: async () => (await api.get<Bag[]>('/bags', {
      params: {
        category: draft.category,
        maxPrice: draft.maxPrice === 30000 || draft.maxPrice === 50000 ? draft.maxPrice : undefined,
        maxDistance: draft.radiusKm,
        includeSoldOut: draft.availableOnly ? undefined : 'true',
        lat: location.lat,
        lng: location.lng,
      },
    })).data,
  });
  const count = preview.data?.filter((bag) => {
    if (draft.availableOnly && bag.quantity <= 0) return false;
    if (draft.openNow && !isStoreOpenNow(bag.store)) return false;
    if (draft.maxPrice === 50000 && bag.price < 30000) return false;
    if (draft.maxPrice === 1000000 && bag.price <= 50000) return false;
    if (draft.pickupWindow === 'any') return true;
    const hour = Number((bag.pickupStart ?? '19:00').split(':')[0]);
    if (draft.pickupWindow === 'morning') return hour < 11;
    if (draft.pickupWindow === 'noon') return hour >= 11 && hour < 14;
    if (draft.pickupWindow === 'afternoon') return hour >= 14 && hour < 18;
    return hour >= 18;
  }).length ?? 0;
  const apply = () => {
    setFilters(draft);
    router.back();
  };
  const reset = () => {
    setDraft({ radiusKm: 3, category: '', pickupWindow: 'any', availableOnly: true, openNow: false });
  };

  return (
    <SafeAreaView style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.32)' }}>
      <View style={{ maxHeight: '94%', minHeight: '86%', backgroundColor: colors.bg, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingHorizontal: 20, paddingTop: 10 }}>
        <View style={{ alignSelf: 'center', width: 42, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: 12 }} />
        <Row between style={{ marginBottom: 20 }}>
          <Text variant="h2">Bộ lọc</Text>
          <Pressable onPress={reset} hitSlop={8}><Text variant="bodySMedium" color={colors.primary500}>Đặt lại</Text></Pressable>
          <IconButton icon={X} size={20} onPress={() => router.back()} />
        </Row>
        {preview.isError ? (
          <Text variant="caption" color={colors.error}>Không tải được số lượng kết quả: {errorMessage(preview.error)}</Text>
        ) : null}
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 22, paddingBottom: 16 }} showsVerticalScrollIndicator={false}>
          <View style={{ gap: 12 }}>
            <Row between><Text variant="bodySMedium">Khoảng cách</Text><Text variant="bodySMedium" color={colors.primary500}>Trong {draft.radiusKm} km</Text></Row>
            <View
              onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
              style={{ height: 28, justifyContent: 'center' }}
            >
              <Pressable
                onPress={(event) => {
                  if (!trackWidth) return;
                  const radiusKm = Math.max(1, Math.min(5, Math.round(event.nativeEvent.locationX / trackWidth * 5)));
                  setDraft({ ...draft, radiusKm });
                }}
                style={{ height: 28, justifyContent: 'center' }}
              >
                <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.border }} />
                <View style={{ position: 'absolute', left: 0, width: trackWidth * (draft.radiusKm / 5), height: 4, borderRadius: 2, backgroundColor: colors.primary500 }} />
                <View style={{ position: 'absolute', left: Math.max(0, trackWidth * (draft.radiusKm / 5) - 9), width: 18, height: 18, borderRadius: 9, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.primary500 }} />
              </Pressable>
            </View>
            <Row between><Text variant="caption" color={colors.textTertiary}>0 km</Text><Text variant="caption" color={colors.textTertiary}>5 km</Text></Row>
          </View>
          <View style={{ gap: 10 }}>
            <Text variant="bodySMedium">Khung giờ nhận</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Chip label="Tất cả" selected={draft.pickupWindow === 'any'} onPress={() => setDraft({ ...draft, pickupWindow: 'any' })} />
              {WINDOWS.map((window) => <Chip key={window.value} label={window.label} selected={draft.pickupWindow === window.value} onPress={() => setDraft({ ...draft, pickupWindow: window.value })} />)}
            </View>
          </View>
          <View style={{ gap: 10 }}>
            <Text variant="bodySMedium">Loại đồ ăn</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Chip label="Tất cả" selected={!draft.category} onPress={() => setDraft({ ...draft, category: '' })} />
              {CATEGORIES.map((category) => <Chip key={category} label={category} selected={draft.category === category} onPress={() => setDraft({ ...draft, category: category === draft.category ? '' : category })} />)}
            </View>
          </View>
          <View style={{ gap: 10 }}>
            <Text variant="bodySMedium">Mức giá</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Chip label="Tất cả" selected={!draft.maxPrice} onPress={() => setDraft({ ...draft, maxPrice: undefined })} />
              <Chip label="Dưới 30k" selected={draft.maxPrice === 30000} onPress={() => setDraft({ ...draft, maxPrice: 30000 })} />
              <Chip label="30k – 50k" selected={draft.maxPrice === 50000} onPress={() => setDraft({ ...draft, maxPrice: 50000 })} />
              <Chip label="Trên 50k" selected={draft.maxPrice === 1000000} onPress={() => setDraft({ ...draft, maxPrice: draft.maxPrice === 1000000 ? undefined : 1000000 })} />
            </View>
          </View>
          <View style={{ gap: 14 }}>
            <Row between><Text variant="bodySMedium">Chỉ hiện túi còn hàng</Text><Toggle value={draft.availableOnly} onChange={(value) => setDraft({ ...draft, availableOnly: value })} /></Row>
            <Row between><Text variant="bodySMedium">Cửa hàng đang mở cửa</Text><Toggle value={draft.openNow} onChange={(value) => setDraft({ ...draft, openNow: value })} /></Row>
          </View>
        </ScrollView>
        <Row gap={10} style={{ paddingTop: 14, paddingBottom: 12 }}>
          <Button label="Hủy" variant="secondary" onPress={() => router.back()} style={{ flex: 1 }} />
          <Button label={preview.isLoading ? 'Đang tải...' : `Xem ${count} kết quả`} onPress={apply} style={{ flex: 1 }} />
        </Row>
      </View>
    </SafeAreaView>
  );
}
