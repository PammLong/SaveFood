import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AlertCircle, CalendarDays, Clock3, Store as StoreIcon } from 'lucide-react-native';
import { Button, Card, Chip, Footer, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { useCart } from '@/context/cart';
import { colors, radius } from '@/theme';

function toMinutes(value: string | undefined, fallback: number) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value ?? '');
  return match ? Number(match[1]) * 60 + Number(match[2]) : fallback;
}

function toTime(value: number) {
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}

function getDayLabel(offset: number) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return `${offset === 0 ? 'Hôm nay' : 'Ngày mai'} · ${date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}`;
}

export default function PickupTime() {
  const { items } = useCart();
  const { note } = useLocalSearchParams<{ note?: string }>();
  const [dayOffset, setDayOffset] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState('');

  const slots = useMemo(() => {
    if (items.length === 0) return [];
    const start = Math.max(...items.map((item) => toMinutes(item.bag.pickupStart, 19 * 60)));
    const end = Math.min(...items.map((item) => toMinutes(item.bag.pickupEnd, 21 * 60)));
    const available: string[] = [];
    for (let minute = start; minute + 30 <= end; minute += 30) {
      available.push(`${toTime(minute)} – ${toTime(minute + 30)}`);
    }
    return available;
  }, [items]);

  useEffect(() => {
    if (!slots.includes(selectedSlot)) setSelectedSlot(slots[0] ?? '');
  }, [selectedSlot, slots]);

  const store = items[0]?.bag.store;
  const pickupSlot = selectedSlot ? `${getDayLabel(dayOffset)}, ${selectedSlot}` : '';

  const continueToConfirm = () => {
    router.push({ pathname: '/buyer/checkout-confirm', params: { pickupSlot, note: typeof note === 'string' ? note : '' } });
  };

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 8, paddingBottom: 20, gap: 18 }}
      header={<TopAppBar title="Thời gian nhận" onBack={() => router.back()} />}
      footer={items.length > 0 ? (
        <Footer style={{ borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg }}>
          <Button
            label={selectedSlot ? `Xác nhận ${selectedSlot}` : 'Không có khung giờ phù hợp'}
            disabled={!selectedSlot}
            onPress={continueToConfirm}
          />
        </Footer>
      ) : undefined}
    >
      {items.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 10 }}>
          <Text variant="h3" center>Giỏ hàng đang trống</Text>
          <Button label="Quay lại giỏ hàng" size="S" onPress={() => router.replace('/buyer/cart')} />
        </Card>
      ) : (
        <>
          <Card style={{ padding: 12 }}>
            <Row gap={10}>
              <View style={{ width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
                <StoreIcon size={20} color={colors.primary500} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodySMedium">{store?.name ?? 'Cửa hàng'}</Text>
                <Text variant="caption" color={colors.textSecondary} numberOfLines={2}>{store?.address ?? 'Địa chỉ cửa hàng'}</Text>
              </View>
            </Row>
          </Card>

          <View style={{ gap: 10 }}>
            <Text variant="h3">Ngày nhận</Text>
            <Row gap={8}>
              {[0, 1].map((offset) => (
                <Chip
                  key={offset}
                  label={getDayLabel(offset)}
                  selected={dayOffset === offset}
                  onPress={() => setDayOffset(offset)}
                  icon={CalendarDays}
                  style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 8 }}
                />
              ))}
            </Row>
          </View>

          <View style={{ gap: 10 }}>
            <Text variant="h3">Khung giờ còn trống</Text>
            {slots.length > 0 ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {slots.map((slot) => {
                  const selected = selectedSlot === slot;
                  return (
                    <Pressable
                      key={slot}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setSelectedSlot(slot)}
                      style={{ width: '48%', minHeight: 48, flexGrow: 1, borderRadius: radius.pill, borderWidth: 1, borderColor: selected ? colors.primary500 : colors.border, backgroundColor: selected ? colors.primary500 : colors.surface, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 }}
                    >
                      <Row gap={6}>
                        <Clock3 size={15} color={selected ? colors.onPrimary : colors.textSecondary} />
                        <Text variant="bodySMedium" color={selected ? colors.onPrimary : colors.text}>{slot}</Text>
                      </Row>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <Card style={{ gap: 8, alignItems: 'center' }}>
                <Text variant="bodySMedium" center>Không có khung giờ chung cho các túi đã chọn.</Text>
                <Text variant="caption" color={colors.textSecondary} center>Quay lại giỏ hàng và chọn túi có giờ nhận phù hợp.</Text>
              </Card>
            )}
          </View>

          <Card style={{ flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.accent50, borderColor: colors.accent50 }}>
            <AlertCircle size={20} color={colors.accent500} />
            <Text variant="bodyS" style={{ flex: 1 }}>
              Cửa hàng giữ túi tối đa 30 phút sau khung giờ đã chọn. Quá thời gian, túi có thể được chuyển cho người mua khác.
            </Text>
          </Card>
        </>
      )}
    </Screen>
  );
}
