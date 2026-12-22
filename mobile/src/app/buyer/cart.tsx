import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Clock3, Leaf, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react-native';
import { imageUrl } from '@/api/client';
import { Button, Card, Footer, Input, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { useCart } from '@/context/cart';
import { colors, radius } from '@/theme';
import { km, money, num } from '@/utils/format';

export default function BuyerCart() {
  const { items, count, subtotal, setQty, remove } = useCart();
  const [note, setNote] = useState('');
  const kgSaved = items.reduce((total, item) => total + (item.bag.weightKg ?? 1) * item.qty, 0);

  const continueToPickup = () => {
    router.push({ pathname: '/buyer/pickup-time', params: { note } });
  };

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 8, paddingBottom: 20, gap: 16 }}
      header={<TopAppBar title={`Giỏ hàng (${count})`} onBack={() => router.back()} />}
      footer={items.length > 0 ? (
        <Footer style={{ borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg }}>
          <Row between>
            <Text variant="bodyS" color={colors.textSecondary}>Tạm tính ({count} túi)</Text>
            <Text variant="h3">{money(subtotal)}</Text>
          </Row>
          <Button label="Chọn giờ nhận hàng" onPress={continueToPickup} />
        </Footer>
      ) : undefined}
    >
      {items.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 36 }}>
          <ShoppingBag size={36} color={colors.primary500} />
          <Text variant="h3" center>Giỏ hàng đang trống</Text>
          <Text variant="bodyS" color={colors.textSecondary} center>Thêm túi bất ngờ để bắt đầu đặt hàng nhé.</Text>
          <Button label="Khám phá túi gần bạn" size="S" onPress={() => router.replace('/buyer/home')} />
        </Card>
      ) : (
        <>
          <Row between>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodySMedium">{items[0].bag.store?.name ?? 'Cửa hàng'}</Text>
              <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
                {items[0].bag.store?.address ?? 'Địa chỉ cửa hàng'}
              </Text>
            </View>
            <Text variant="caption" color={colors.textSecondary}>{km(items[0].bag.distance)}</Text>
          </Row>

          {items.map(({ bag, qty }) => (
            <Card key={bag._id} style={{ padding: 12 }}>
              <Row gap={12} style={{ alignItems: 'stretch' }}>
                <View style={{ width: 82, height: 82, borderRadius: radius.md, backgroundColor: colors.primary50, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
                  {bag.image ? (
                    <Image source={{ uri: imageUrl(bag.image) }} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
                  ) : (
                    <ShoppingBag size={24} color={colors.primary500} />
                  )}
                </View>
                <View style={{ flex: 1, justifyContent: 'space-between', gap: 6 }}>
                  <View style={{ gap: 2 }}>
                    <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{bag.store?.name ?? 'Cửa hàng'}</Text>
                    <Text variant="bodySMedium" numberOfLines={1}>{bag.title}</Text>
                    <Row gap={4}>
                      <Clock3 size={13} color={colors.textSecondary} />
                      <Text variant="caption" color={colors.textSecondary}>{bag.pickupStart ?? '19:00'} – {bag.pickupEnd ?? '21:00'}</Text>
                    </Row>
                  </View>
                  <Row between>
                    <View style={{ gap: 1 }}>
                      <Text variant="bodySMedium" color={colors.primary700}>{money(bag.price)}</Text>
                      {bag.originalPrice ? (
                        <Text variant="caption" color={colors.textTertiary} style={{ textDecorationLine: 'line-through' }}>
                          {money(bag.originalPrice)}
                        </Text>
                      ) : null}
                    </View>
                    <Row gap={8}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Giảm số lượng ${bag.title}`}
                        onPress={() => qty === 1 ? remove(bag._id) : setQty(bag._id, qty - 1)}
                        style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}
                      >
                        {qty === 1 ? <Trash2 size={14} color={colors.textSecondary} /> : <Minus size={14} color={colors.textSecondary} />}
                      </Pressable>
                      <Text variant="bodySMedium">{qty}</Text>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Tăng số lượng ${bag.title}`}
                        disabled={qty >= bag.quantity}
                        onPress={() => setQty(bag._id, qty + 1)}
                        style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primary500, alignItems: 'center', justifyContent: 'center', opacity: qty >= bag.quantity ? 0.45 : 1 }}
                      >
                        <Plus size={15} color={colors.onPrimary} />
                      </Pressable>
                    </Row>
                  </Row>
                </View>
              </Row>
            </Card>
          ))}

          <View style={{ gap: 8 }}>
            <Text variant="bodySMedium">Ghi chú cho cửa hàng</Text>
            <Input
              multiline
              placeholder="Nhập ghi chú (không bắt buộc)"
              value={note}
              onChangeText={setNote}
            />
          </View>

          <Card style={{ flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.primary50, borderColor: colors.primary50 }}>
            <Leaf size={20} color={colors.primary700} />
            <Text variant="bodyS" color={colors.primary700} style={{ flex: 1 }}>
              Đơn hàng này giúp cứu khoảng {num(kgSaved)} kg thực phẩm khỏi bị lãng phí.
            </Text>
          </Card>
        </>
      )}
    </Screen>
  );
}
