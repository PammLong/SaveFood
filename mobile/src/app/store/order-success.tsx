import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Check, Leaf } from 'lucide-react-native';
import { api } from '@/api/client';
import type { StoreDashboard } from '@/api/types';
import { Button, Divider, Footer, Row, Screen, Text } from '@/components/ui';
import { colors, radius } from '@/theme';
import { dateVN, money, num, timeVN } from '@/utils/format';

export default function StoreOrderSuccessScreen() {
  const params = useLocalSearchParams<{
    orderId?: string;
    code?: string;
    pickupCode?: string;
    buyerName?: string;
    qty?: string;
    total?: string;
    completedAt?: string;
  }>();

  const dashboardQuery = useQuery({
    queryKey: ['store-dashboard'],
    queryFn: async () => (await api.get<StoreDashboard>('/stores/mine/dashboard')).data,
  });

  const code = params.code || '—';
  const pickupCode = params.pickupCode || code;
  const buyerName = params.buyerName || 'khách hàng';
  const qty = Number(params.qty || 1);
  const total = Number(params.total || 0);
  const netRevenue = Math.round(total * 0.9);
  const completedAt = params.completedAt || new Date().toISOString();

  const bagsToday = dashboardQuery.data?.bagsToday;
  const kgSaved = dashboardQuery.data?.kgSaved;

  return (
    <Screen
      bg={colors.surface}
      scroll
      contentStyle={{
        paddingTop: 40,
        paddingBottom: 16,
        gap: 14,
        alignItems: 'center',
      }}
      footer={
        <Footer style={{ backgroundColor: colors.surface, gap: 14, paddingBottom: 12 }}>
          <Button
            label="Quét đơn tiếp theo"
            onPress={() => router.replace('/store/order-scan')}
          />
          <Button
            label="Về danh sách đơn"
            variant="secondary"
            onPress={() => router.replace('/store/order-history')}
          />
        </Footer>
      }
    >
      <View
        style={{
          width: 150,
          height: 150,
          borderRadius: 75,
          backgroundColor: colors.primary50,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: 96,
            height: 96,
            borderRadius: 48,
            backgroundColor: colors.primary500,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Check size={52} color={colors.onPrimary} strokeWidth={2.5} />
        </View>
      </View>

      <Text variant="h1" center>
        Giao túi thành công!
      </Text>

      <Text variant="body" color={colors.textSecondary} center>
        Mã {pickupCode} hợp lệ. Hãy trao túi cho khách {buyerName}.
      </Text>

      <View
        style={{
          width: '100%',
          backgroundColor: colors.bg,
          borderRadius: radius.lg,
          padding: 16,
          gap: 8,
        }}
      >
        <Row between>
          <Text variant="bodyS" color={colors.textSecondary}>Đơn hàng</Text>
          <Text variant="bodySMedium">#{code}</Text>
        </Row>

        <Row between>
          <Text variant="bodyS" color={colors.textSecondary}>Sản phẩm</Text>
          <Text variant="bodySMedium">{qty} túi bất ngờ</Text>
        </Row>

        <Row between>
          <Text variant="bodyS" color={colors.textSecondary}>Thời gian</Text>
          <Text variant="bodySMedium">
            {timeVN(completedAt)} · {dateVN(completedAt)}
          </Text>
        </Row>

        <Divider style={{ marginVertical: 2 }} />

        <Row between>
          <Text variant="bodyS" color={colors.textSecondary}>Doanh thu</Text>
          <Text variant="h3" color={colors.primary500}>
            +{money(netRevenue)}
          </Text>
        </Row>
      </View>

      <Row
        gap={8}
        style={{
          width: '100%',
          backgroundColor: colors.primary50,
          borderRadius: radius.md,
          padding: 12,
        }}
      >
        <Leaf size={20} color={colors.primary500} strokeWidth={2} />
        <Text variant="bodySMedium" color={colors.primary700} style={{ flex: 1 }}>
          {bagsToday !== undefined && kgSaved !== undefined
            ? `Hôm nay cửa hàng đã cứu ${bagsToday} túi · ${num(kgSaved)} kg đồ ăn`
            : `Đơn này đã giúp cứu ${qty} túi đồ ăn cho cộng đồng`}
        </Text>
      </Row>
    </Screen>
  );
}

