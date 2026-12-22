import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { RefreshControl, View } from 'react-native';
import { api, errorMessage } from '@/api/client';
import type { StoreDashboard } from '@/api/types';
import { Button, Card, Loading, Row, Screen, Text } from '@/components/ui';
import { colors, radius } from '@/theme';
import { dateVN, money } from '@/utils/format';

function MetricCard({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <Card style={{ flex: 1, gap: 4 }}>
      <Text variant="caption" color={colors.textSecondary}>{label}</Text>
      <Text variant="h3" color={colors.primary700}>{value}</Text>
      {detail ? <Text variant="caption" color={colors.textSecondary}>{detail}</Text> : null}
    </Card>
  );
}

export default function StoreDashboard() {
  const dashboardQuery = useQuery({
    queryKey: ['store-dashboard'],
    queryFn: async () => (await api.get<StoreDashboard>('/stores/mine/dashboard')).data,
  });
  const data = dashboardQuery.data;

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 16, paddingBottom: 24, gap: 16 }}
      refreshControl={
        <RefreshControl
          refreshing={dashboardQuery.isRefetching}
          onRefresh={() => dashboardQuery.refetch()}
          tintColor={colors.primary500}
          colors={[colors.primary500]}
        />
      }
    >
      <View style={{ gap: 4 }}>
        <Text variant="h1">Tổng quan cửa hàng</Text>
        <Text variant="bodyS" color={colors.textSecondary}>
          {data?.store.name ?? 'Theo dõi hoạt động kinh doanh của bạn.'}
        </Text>
      </View>

      {dashboardQuery.isLoading ? <Loading style={{ minHeight: 180 }} /> : null}
      {dashboardQuery.isError ? (
        <Card style={{ alignItems: 'center', gap: 12 }}>
          <Text color={colors.error} center>{errorMessage(dashboardQuery.error)}</Text>
          <Button label="Thử lại" size="S" variant="secondary" onPress={() => dashboardQuery.refetch()} />
        </Card>
      ) : null}

      {data ? (
        <>
          <Row gap={12}>
            <MetricCard label="Doanh thu hôm nay" value={money(data.revenueToday)} />
            <MetricCard label="Túi đã bán hôm nay" value={`${data.bagsToday}`} detail={`${data.kgSaved} kg thực phẩm được cứu`} />
          </Row>
          <Row gap={12}>
            <MetricCard label="Đơn chờ xử lý" value={`${data.pending}`} />
            <MetricCard label="Đơn sẵn sàng" value={`${data.ready}`} />
          </Row>
          <Card style={{ gap: 8 }}>
            <Text variant="caption" color={colors.textSecondary}>Túi đang hoạt động</Text>
            <Text variant="h2" color={colors.primary700}>{data.activeBags}</Text>
          </Card>

          <Row gap={12}>
            <Button
              label="Quản lý túi"
              size="S"
              variant="secondary"
              full={false}
              style={{ flex: 1 }}
              onPress={() => router.push('/store/bags')}
            />
            <Button
              label="Xem đơn hàng"
              size="S"
              full={false}
              style={{ flex: 1 }}
              onPress={() => router.push('/store/orders')}
            />
          </Row>

          <View style={{ gap: 12 }}>
            <Row between>
              <Text variant="h3">Đơn hàng mới</Text>
              <Text variant="caption" color={colors.textSecondary}>Cập nhật {dateVN(new Date().toISOString())}</Text>
            </Row>
            {data.recent.length === 0 ? (
              <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 24 }}>
                <Text variant="bodySMedium">Chưa có đơn hàng mới</Text>
                <Text variant="caption" color={colors.textSecondary} center>
                  Đơn đang xử lý sẽ xuất hiện ở đây.
                </Text>
              </Card>
            ) : data.recent.map((order) => (
              <Card key={order._id} style={{ gap: 8, borderRadius: radius.lg }}>
                <Row between>
                  <Text variant="bodySMedium">{order.code}</Text>
                  <Text
                    variant="captionMedium"
                    color={order.status === 'ready' ? colors.primary700 : colors.warning}
                  >
                    {order.status === 'ready' ? 'Sẵn sàng nhận' : 'Đang xử lý'}
                  </Text>
                </Row>
                <Text variant="bodyS">{order.bag?.title ?? 'Túi bất ngờ'} · {order.qty} túi</Text>
                <Row between>
                  <Text variant="caption" color={colors.textSecondary}>{order.buyer?.name ?? 'Khách hàng'}</Text>
                  <Text variant="bodySMedium" color={colors.primary700}>{money(order.total)}</Text>
                </Row>
              </Card>
            ))}
          </View>
        </>
      ) : null}
    </Screen>
  );
}
