import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { Camera, CircleAlert, Store as StoreIcon } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Order } from '@/api/types';
import { Button, Card, Chip, Input, Loading, Screen, Text, TopAppBar } from '@/components/ui';
import { colors, radius } from '@/theme';
import { money } from '@/utils/format';

const ISSUES = ['Túi thiếu món', 'Chất lượng không đảm bảo', 'Không đúng mô tả', 'Cửa hàng đóng cửa', 'Vấn đề khác'];

export default function OrderReport() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const id = typeof orderId === 'string' ? orderId : '';
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [detail, setDetail] = useState('');
  const [photoUri, setPhotoUri] = useState<string>();
  const orderQuery = useQuery({
    queryKey: ['buyer-order', id],
    queryFn: async () => (await api.get<Order>(`/orders/${id}`)).data,
    enabled: !!id,
  });
  const reportMutation = useMutation({
    mutationFn: async () => (await api.post(`/orders/${id}/report`, { reason, detail: detail.trim() })).data,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['buyer-order', id] });
      router.replace({ pathname: '/buyer/order-detail', params: { orderId: id } });
    },
  });
  const addPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (!result.canceled) setPhotoUri(result.assets[0]?.uri);
  };

  return (
    <Screen
      scroll
      header={<TopAppBar title="Báo cáo vấn đề" onBack={() => router.back()} />}
      contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 16 }}
      footer={orderQuery.data ? (
        <View style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, backgroundColor: colors.bg }}>
          <Button label="Gửi báo cáo" loading={reportMutation.isPending} disabled={!reason || !detail.trim()} onPress={() => reportMutation.mutate()} />
        </View>
      ) : undefined}
    >
      {orderQuery.isLoading ? <Loading style={{ minHeight: 220 }} /> : null}
      {orderQuery.isError ? <Text color={colors.error} center>{errorMessage(orderQuery.error)}</Text> : null}
      {orderQuery.data ? (
        <>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
              <StoreIcon size={21} color={colors.primary500} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodySMedium">{orderQuery.data.store?.name ?? 'Cửa hàng'}</Text>
              <Text variant="caption" color={colors.textSecondary}>{orderQuery.data.bag?.title ?? 'Túi bất ngờ'} · #{orderQuery.data.code}</Text>
            </View>
            <Text variant="captionMedium" color={colors.primary700}>{money(orderQuery.data.total)}</Text>
          </Card>
          <View style={{ gap: 10 }}>
            <Text variant="h3">Bạn gặp vấn đề gì?</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {ISSUES.map((issue) => <Chip key={issue} label={issue} selected={reason === issue} onPress={() => setReason(issue)} />)}
            </View>
          </View>
          <Input label="Mô tả chi tiết" value={detail} onChangeText={setDetail} placeholder="Cho chúng tôi biết thêm thông tin..." multiline />
          <Card style={{ gap: 10 }}>
            <Text variant="bodySMedium">Ảnh minh chứng (không bắt buộc)</Text>
            <Pressable onPress={() => void addPhoto()} style={{ minHeight: 96, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {photoUri ? (
                <Image source={{ uri: photoUri }} style={{ width: '100%', height: 150, resizeMode: 'cover' }} />
              ) : (
                <View style={{ alignItems: 'center', gap: 6 }}>
                  <Camera size={24} color={colors.primary500} />
                  <Text variant="caption" color={colors.textSecondary}>Chọn ảnh từ thiết bị</Text>
                </View>
              )}
            </Pressable>
            <Text variant="caption" color={colors.textTertiary}>Ảnh chỉ xem trước; API báo cáo hiện chưa hỗ trợ tải ảnh lên.</Text>
          </Card>
          <Card style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: colors.infoBg, borderColor: colors.infoBg }}>
            <CircleAlert size={18} color={colors.info} />
            <Text variant="caption" color={colors.textSecondary} style={{ flex: 1 }}>FoodSave sẽ tiếp nhận báo cáo và phản hồi trong vòng 24 giờ.</Text>
          </Card>
          {reportMutation.isError ? <Text variant="caption" color={colors.error}>{errorMessage(reportMutation.error)}</Text> : null}
        </>
      ) : null}
    </Screen>
  );
}
