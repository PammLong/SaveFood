import { useEffect, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Info, Minus, Plus } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Bag, Order } from '@/api/types';
import { Button, Card, Footer, Input, Loading, Row, Screen, Text, Toggle, TopAppBar } from '@/components/ui';
import { colors, radius } from '@/theme';

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function digitsOnly(value: string) {
  return value.replace(/[^\d]/g, '');
}

function formatMoneyInput(digits: string) {
  if (!digits) return '';
  return Number(digits).toLocaleString('vi-VN').replace(/,/g, '.');
}

export default function StoreBagEditScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const queryClient = useQueryClient();

  const bagsQuery = useQuery({
    queryKey: ['store-bags'],
    queryFn: async () => (await api.get<Bag[]>('/stores/mine/bags')).data,
  });

  const ordersQuery = useQuery({
    queryKey: ['store-orders'],
    queryFn: async () => (await api.get<Order[]>('/orders')).data,
  });

  const bag = useMemo(() => bagsQuery.data?.find((b) => b._id === id), [bagsQuery.data, id]);

  const { soldQty, waitingOrders } = useMemo(() => {
    if (!id) return { soldQty: 0, waitingOrders: 0 };
    let sold = 0;
    let waiting = 0;
    for (const order of ordersQuery.data ?? []) {
      const bagId = typeof order.bag === 'string' ? order.bag : order.bag?._id;
      if (bagId !== id || order.status === 'cancelled') continue;
      sold += order.qty ?? 1;
      if (order.status === 'pending' || order.status === 'ready') waiting += 1;
    }
    return { soldQty: sold, waitingOrders: waiting };
  }, [ordersQuery.data, id]);

  const [hydratedId, setHydratedId] = useState<string>();
  const [title, setTitle] = useState('');
  const [originalDigits, setOriginalDigits] = useState('');
  const [priceDigits, setPriceDigits] = useState('');
  const [quantity, setQuantity] = useState(0);
  const [pickupStart, setPickupStart] = useState('19:00');
  const [pickupEnd, setPickupEnd] = useState('21:00');
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState<string>();

  useEffect(() => {
    if (!bag || hydratedId === bag._id) return;
    setHydratedId(bag._id);
    setTitle(bag.title ?? '');
    setOriginalDigits(bag.originalPrice ? String(Math.round(bag.originalPrice)) : '');
    setPriceDigits(bag.price ? String(Math.round(bag.price)) : '');
    setQuantity(bag.quantity ?? 0);
    setPickupStart(bag.pickupStart ?? '19:00');
    setPickupEnd(bag.pickupEnd ?? '21:00');
    setIsActive(bag.status === 'active' && (bag.quantity ?? 0) > 0);
  }, [bag, hydratedId]);

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['store-bags'] }),
      queryClient.invalidateQueries({ queryKey: ['store-dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['bags'] }),
    ]);
  };

  const updateMutation = useMutation({
    mutationFn: async (body: {
      title: string;
      price: number;
      originalPrice?: number;
      quantity: number;
      pickupStart: string;
      pickupEnd: string;
      status: Bag['status'];
    }) => (await api.patch<Bag>(`/stores/mine/bags/${id}`, body)).data,
    onSuccess: async () => {
      await invalidateAll();
      router.replace('/store/bags');
    },
    onError: (error) => Alert.alert('Không thể lưu thay đổi', errorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await api.delete(`/stores/mine/bags/${id}`);
    },
    onSuccess: async () => {
      await invalidateAll();
      router.replace('/store/bags');
    },
    onError: (error) => Alert.alert('Không thể xóa túi', errorMessage(error)),
  });

  const submit = () => {
    if (!id) return;
    const trimmedTitle = title.trim();
    const salePrice = priceDigits ? Number(priceDigits) : 0;
    const originalPrice = originalDigits ? Number(originalDigits) : 0;
    if (!trimmedTitle) return setFormError('Vui lòng nhập tên túi.');
    if (!salePrice || salePrice <= 0) return setFormError('Giá bán phải lớn hơn 0.');
    if (originalPrice > 0 && originalPrice < salePrice) {
      return setFormError('Giá trị gốc phải lớn hơn hoặc bằng giá bán.');
    }
    const start = pickupStart.trim();
    const end = pickupEnd.trim();
    if (!TIME_RE.test(start) || !TIME_RE.test(end)) {
      return setFormError('Khung giờ nhận cần đúng định dạng HH:mm (ví dụ 19:00).');
    }
    if (start >= end) {
      return setFormError('Giờ kết thúc phải sau giờ bắt đầu.');
    }

    setFormError(undefined);
    const status: Bag['status'] = quantity <= 0 ? 'soldout' : isActive ? 'active' : 'paused';
    updateMutation.mutate({
      title: trimmedTitle,
      price: salePrice,
      ...(originalPrice > 0 ? { originalPrice } : {}),
      quantity,
      pickupStart: start,
      pickupEnd: end,
      status,
    });
  };

  const confirmDelete = () => {
    Alert.alert(
      'Xóa túi này?',
      'Túi sẽ bị gỡ khỏi danh sách cửa hàng. Thao tác này không thể hoàn tác.',
      [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Xóa túi', style: 'destructive', onPress: () => deleteMutation.mutate() },
      ],
    );
  };

  const handleToggle = (next: boolean) => {
    if (next && quantity <= 0) {
      setFormError('Vui lòng tăng số túi còn lại lớn hơn 0 trước khi mở bán.');
      return;
    }
    setFormError(undefined);
    setIsActive(next);
  };

  const totalPosted = quantity + soldQty;
  const statusPalette =
    quantity <= 0
      ? { label: 'Hết hàng', bg: colors.bg, titleColor: colors.error, subColor: colors.textSecondary }
      : isActive
        ? { label: 'Đang bán', bg: colors.primary50, titleColor: colors.primary700, subColor: colors.primary700 }
        : { label: 'Tạm dừng', bg: colors.accent50, titleColor: colors.accent500, subColor: colors.accent500 };

  const statusSubtitle =
    soldQty > 0 || waitingOrders > 0
      ? `Đã bán ${soldQty}/${totalPosted} túi · ${waitingOrders} đơn chờ nhận`
      : 'Chưa có đơn đặt cho túi này';

  const noticeText =
    waitingOrders > 0
      ? `Có ${waitingOrders} đơn đang chờ nhận. Thay đổi khung giờ chưa tự động gửi thông báo cho khách.`
      : 'Thay đổi thông tin sẽ hiển thị ngay cho khách hàng.';

  const busy = updateMutation.isPending || deleteMutation.isPending;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        bg={colors.surface}
        scroll
        header={<TopAppBar title="Chỉnh sửa túi" />}
        contentStyle={{ paddingTop: 4, paddingBottom: 16, gap: 12 }}
        footer={
          bag ? (
            <Footer style={{ backgroundColor: colors.surface, gap: 12, paddingBottom: 12 }}>
              <Button label="Lưu thay đổi" loading={updateMutation.isPending} disabled={busy} onPress={submit} />
              <Pressable
                disabled={busy}
                onPress={confirmDelete}
                hitSlop={8}
                style={({ pressed }) => ({
                  alignSelf: 'center',
                  opacity: busy ? 0.5 : pressed ? 0.65 : 1,
                })}
              >
                <Text variant="bodySMedium" color={colors.error}>
                  Xóa túi này
                </Text>
              </Pressable>
            </Footer>
          ) : undefined
        }
      >
        {bagsQuery.isLoading ? <Loading style={{ minHeight: 240 }} /> : null}

        {bagsQuery.isError ? (
          <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
            <Text variant="bodyS" color={colors.error} center>
              {errorMessage(bagsQuery.error)}
            </Text>
            <Button label="Thử lại" size="S" variant="secondary" full={false} onPress={() => bagsQuery.refetch()} />
          </Card>
        ) : null}

        {!bagsQuery.isLoading && !bagsQuery.isError && !bag ? (
          <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
            <Text variant="h3">Không tìm thấy túi</Text>
            <Text variant="bodyS" color={colors.textSecondary} center>
              Túi có thể đã bị xóa hoặc không thuộc cửa hàng này.
            </Text>
            <Button label="Quay lại danh sách" size="S" variant="secondary" full={false} onPress={() => router.replace('/store/bags')} />
          </Card>
        ) : null}

        {bag ? (
          <>
            <Row
              gap={10}
              style={{
                backgroundColor: statusPalette.bg,
                borderRadius: 14,
                paddingHorizontal: 14,
                paddingVertical: 12,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text variant="bodySMedium" color={statusPalette.titleColor}>
                  {statusPalette.label}
                </Text>
                <Text variant="caption" color={statusPalette.subColor}>
                  {statusSubtitle}
                </Text>
              </View>
              <Toggle value={isActive && quantity > 0} onChange={handleToggle} />
            </Row>

            <Input
              label="Tên túi"
              value={title}
              onChangeText={(value) => {
                setTitle(value);
                setFormError(undefined);
              }}
              placeholder="Túi bất ngờ bánh ngọt"
            />

            <Row gap={12}>
              <Input
                label="Giá trị gốc"
                value={formatMoneyInput(originalDigits)}
                onChangeText={(value) => {
                  setOriginalDigits(digitsOnly(value));
                  setFormError(undefined);
                }}
                keyboardType="number-pad"
                placeholder="120.000"
                right={
                  <Text variant="body" color={colors.textSecondary}>
                    đ
                  </Text>
                }
                containerStyle={{ flex: 1 }}
              />
              <Input
                label="Giá bán"
                value={formatMoneyInput(priceDigits)}
                onChangeText={(value) => {
                  setPriceDigits(digitsOnly(value));
                  setFormError(undefined);
                }}
                keyboardType="number-pad"
                placeholder="45.000"
                right={
                  <Text variant="body" color={colors.textSecondary}>
                    đ
                  </Text>
                }
                containerStyle={{ flex: 1 }}
              />
            </Row>

            <Row
              gap={12}
              style={{
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 14,
                paddingHorizontal: 14,
                paddingVertical: 10,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text variant="bodySMedium">Số túi còn lại</Text>
                <Text variant="caption" color={colors.textSecondary}>
                  Tổng đăng: {totalPosted} túi
                </Text>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Giảm số lượng còn lại"
                disabled={quantity <= 0}
                onPress={() => {
                  setQuantity((q) => {
                    const next = Math.max(0, q - 1);
                    if (next === 0) setIsActive(false);
                    return next;
                  });
                }}
                style={({ pressed }) => ({
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: quantity <= 0 ? 0.45 : pressed ? 0.7 : 1,
                })}
              >
                <Minus size={16} color={colors.text} strokeWidth={2} />
              </Pressable>

              <Text variant="h3" style={{ minWidth: 24, textAlign: 'center' }}>
                {quantity}
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tăng số lượng còn lại"
                onPress={() => {
                  setQuantity((q) => q + 1);
                  setFormError(undefined);
                }}
                style={({ pressed }) => ({
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: colors.primary500,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                <Plus size={16} color={colors.onPrimary} strokeWidth={2} />
              </Pressable>
            </Row>

            <Row gap={12}>
              <Input
                label="Nhận từ"
                value={pickupStart}
                onChangeText={(value) => {
                  setPickupStart(value);
                  setFormError(undefined);
                }}
                placeholder="19:00"
                maxLength={5}
                keyboardType="numbers-and-punctuation"
                containerStyle={{ flex: 1 }}
              />
              <Input
                label="Đến"
                value={pickupEnd}
                onChangeText={(value) => {
                  setPickupEnd(value);
                  setFormError(undefined);
                }}
                placeholder="21:30"
                maxLength={5}
                keyboardType="numbers-and-punctuation"
                containerStyle={{ flex: 1 }}
              />
            </Row>

            <Row
              gap={8}
              style={{
                alignItems: 'flex-start',
                backgroundColor: colors.accent50,
                borderRadius: radius.md,
                padding: 12,
              }}
            >
              <Info size={19} color={colors.accent500} strokeWidth={2} style={{ marginTop: 1 }} />
              <Text variant="bodyS" color={colors.text} style={{ flex: 1 }}>
                {noticeText}
              </Text>
            </Row>

            {formError ? (
              <Text variant="caption" color={colors.error}>
                {formError}
              </Text>
            ) : null}
          </>
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

