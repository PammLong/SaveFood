import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, RefreshControl, ScrollView, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '@/api/client';
import type { Bag } from '@/api/types';
import { Button, Card, Input, Loading, Row, Screen, Text } from '@/components/ui';
import { colors, radius } from '@/theme';
import { money } from '@/utils/format';

type BagForm = {
  title: string;
  category: string;
  price: string;
  originalPrice: string;
  quantity: string;
  pickupStart: string;
  pickupEnd: string;
  description: string;
};

const EMPTY_FORM: BagForm = {
  title: '',
  category: '',
  price: '',
  originalPrice: '',
  quantity: '1',
  pickupStart: '19:00',
  pickupEnd: '21:00',
  description: '',
};

const BAG_STATUS = {
  active: { label: 'Đang bán', color: colors.primary700, background: colors.primary50 },
  paused: { label: 'Đang tạm dừng', color: colors.warning, background: colors.warningBg },
  soldout: { label: 'Đã hết hàng', color: colors.textSecondary, background: colors.bg },
} as const;

export default function StoreBags() {
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<BagForm>(EMPTY_FORM);
  const [formError, setFormError] = useState<string>();
  const queryClient = useQueryClient();
  const bagsQuery = useQuery({
    queryKey: ['store-bags'],
    queryFn: async () => (await api.get<Bag[]>('/stores/mine/bags')).data,
  });

  const refreshRelated = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['store-bags'] }),
      queryClient.invalidateQueries({ queryKey: ['store-dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['bags'] }),
    ]);
  };

  const createMutation = useMutation({
    mutationFn: async (body: Record<string, string | number>) => {
      await api.post('/stores/mine/bags', body);
    },
    onSuccess: async () => {
      setFormOpen(false);
      setForm(EMPTY_FORM);
      setFormError(undefined);
      await refreshRelated();
    },
    onError: (error) => Alert.alert('Không thể tạo túi', errorMessage(error)),
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ bagId, status }: { bagId: string; status: 'active' | 'paused' }) => {
      await api.patch(`/stores/mine/bags/${bagId}`, { status });
    },
    onSuccess: refreshRelated,
    onError: (error) => Alert.alert('Không thể cập nhật túi', errorMessage(error)),
  });

  const setField = (field: keyof BagForm) => (value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFormError(undefined);
  };
  const submit = () => {
    const price = Number(form.price);
    const quantity = Number(form.quantity);
    if (!form.title.trim()) return setFormError('Vui lòng nhập tên túi.');
    if (!Number.isFinite(price) || price <= 0) return setFormError('Giá bán phải lớn hơn 0.');
    if (!Number.isInteger(quantity) || quantity <= 0) return setFormError('Số lượng phải là số nguyên lớn hơn 0.');
    const originalPrice = form.originalPrice ? Number(form.originalPrice) : undefined;
    if (originalPrice !== undefined && (!Number.isFinite(originalPrice) || originalPrice < price)) {
      return setFormError('Giá gốc phải lớn hơn hoặc bằng giá bán.');
    }
    if (!form.pickupStart.trim() || !form.pickupEnd.trim()) return setFormError('Vui lòng nhập khung giờ nhận.');
    createMutation.mutate({
      title: form.title.trim(),
      category: form.category.trim(),
      price,
      ...(originalPrice === undefined ? {} : { originalPrice }),
      quantity,
      pickupStart: form.pickupStart.trim(),
      pickupEnd: form.pickupEnd.trim(),
      description: form.description.trim(),
    });
  };

  return (
    <>
      <Screen
        scroll
        contentStyle={{ paddingTop: 16, paddingBottom: 24, gap: 16 }}
        refreshControl={
          <RefreshControl
            refreshing={bagsQuery.isRefetching}
            onRefresh={() => bagsQuery.refetch()}
            tintColor={colors.primary500}
            colors={[colors.primary500]}
          />
        }
      >
        <Row between>
          <View style={{ flex: 1, gap: 4 }}>
            <Text variant="h1">Túi bất ngờ</Text>
            <Text variant="bodyS" color={colors.textSecondary}>Quản lý các túi đang bán tại cửa hàng.</Text>
          </View>
          <Button label="Tạo túi" size="S" full={false} onPress={() => setFormOpen(true)} />
        </Row>

        {bagsQuery.isLoading ? <Loading style={{ minHeight: 180 }} /> : null}
        {bagsQuery.isError ? (
          <Card style={{ alignItems: 'center', gap: 12 }}>
            <Text variant="bodyS" color={colors.error} center>{errorMessage(bagsQuery.error)}</Text>
            <Button label="Thử lại" size="S" variant="secondary" onPress={() => bagsQuery.refetch()} />
          </Card>
        ) : null}
        {bagsQuery.data?.length === 0 ? (
          <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
            <Text variant="h3">Chưa có túi nào</Text>
            <Text variant="bodyS" color={colors.textSecondary} center>
              Tạo túi đầu tiên để khách hàng có thể tìm thấy đồ ăn của bạn.
            </Text>
            <Button label="Tạo túi mới" size="S" onPress={() => setFormOpen(true)} />
          </Card>
        ) : null}
        {bagsQuery.data?.map((bag) => {
          const status = BAG_STATUS[bag.status];
          const isUpdating = toggleMutation.isPending && toggleMutation.variables.bagId === bag._id;
          return (
            <Card key={bag._id} style={{ gap: 12 }}>
              <Row between>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text variant="h3">{bag.title}</Text>
                  {bag.category ? <Text variant="caption" color={colors.textSecondary}>{bag.category}</Text> : null}
                </View>
                <View style={{ borderRadius: radius.pill, backgroundColor: status.background, paddingHorizontal: 10, paddingVertical: 5 }}>
                  <Text variant="captionMedium" color={status.color}>{status.label}</Text>
                </View>
              </Row>
              {bag.description ? <Text variant="bodyS" color={colors.textSecondary}>{bag.description}</Text> : null}
              <View style={{ height: 1, backgroundColor: colors.border }} />
              <Row between>
                <Text variant="bodyS" color={colors.textSecondary}>Giá bán</Text>
                <Text variant="bodySMedium" color={colors.primary700}>{money(bag.price)}</Text>
              </Row>
              <Row between>
                <Text variant="bodyS" color={colors.textSecondary}>Số lượng còn</Text>
                <Text variant="bodySMedium">{bag.quantity}</Text>
              </Row>
              <Row between>
                <Text variant="bodyS" color={colors.textSecondary}>Giờ nhận</Text>
                <Text variant="bodySMedium">{bag.pickupStart ?? '--:--'} – {bag.pickupEnd ?? '--:--'}</Text>
              </Row>
              {bag.status !== 'soldout' ? (
                <Button
                  label={bag.status === 'active' ? 'Tạm dừng bán' : 'Tiếp tục bán'}
                  size="S"
                  variant={bag.status === 'active' ? 'secondary' : 'primary'}
                  loading={isUpdating}
                  disabled={toggleMutation.isPending && !isUpdating}
                  onPress={() => toggleMutation.mutate({ bagId: bag._id, status: bag.status === 'active' ? 'paused' : 'active' })}
                />
              ) : null}
            </Card>
          );
        })}
      </Screen>

      <Modal visible={formOpen} transparent animationType="fade" onRequestClose={() => setFormOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: colors.overlay }}
        >
          <Card style={{ maxHeight: '90%', padding: 0, overflow: 'hidden' }}>
            <ScrollView
              style={{ flexShrink: 1 }}
              contentContainerStyle={{ padding: 16, gap: 12 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text variant="h3">Tạo túi bất ngờ</Text>
              <Input label="Tên túi" value={form.title} onChangeText={setField('title')} placeholder="Ví dụ: Túi bánh cuối ngày" />
              <Input label="Danh mục" value={form.category} onChangeText={setField('category')} placeholder="Ví dụ: Bánh ngọt" />
              <Row gap={10}>
                <Input
                  label="Giá bán (đ)"
                  value={form.price}
                  onChangeText={(value) => setField('price')(value.replace(/[^\d]/g, ''))}
                  keyboardType="number-pad"
                  placeholder="30000"
                  containerStyle={{ flex: 1 }}
                />
                <Input
                  label="Giá gốc (đ)"
                  value={form.originalPrice}
                  onChangeText={(value) => setField('originalPrice')(value.replace(/[^\d]/g, ''))}
                  keyboardType="number-pad"
                  placeholder="80000"
                  containerStyle={{ flex: 1 }}
                />
              </Row>
              <Input
                label="Số lượng"
                value={form.quantity}
                onChangeText={(value) => setField('quantity')(value.replace(/[^\d]/g, ''))}
                keyboardType="number-pad"
                placeholder="1"
              />
              <Row gap={10}>
                <Input label="Bắt đầu nhận" value={form.pickupStart} onChangeText={setField('pickupStart')} placeholder="19:00" containerStyle={{ flex: 1 }} />
                <Input label="Kết thúc nhận" value={form.pickupEnd} onChangeText={setField('pickupEnd')} placeholder="21:00" containerStyle={{ flex: 1 }} />
              </Row>
              <Input label="Mô tả" value={form.description} onChangeText={setField('description')} placeholder="Mô tả ngắn về túi" multiline />
              {formError ? <Text variant="caption" color={colors.error}>{formError}</Text> : null}
              <Button label="Tạo túi" loading={createMutation.isPending} onPress={submit} />
              <Button label="Đóng" variant="ghost" size="S" disabled={createMutation.isPending} onPress={() => setFormOpen(false)} />
            </ScrollView>
          </Card>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
