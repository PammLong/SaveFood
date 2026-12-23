import { useMemo, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Clock3, MapPin, PackageCheck } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { VolunteerTask, VolunteerTaskStats } from '@/api/types';
import { Button, Card, Chip, Loading, Row, Screen, Text } from '@/components/ui';
import { colors, radius } from '@/theme';
import { dateVN, num } from '@/utils/format';

function HistoryCard({ task }: { task: VolunteerTask }) {
  return <Card style={{ gap: 10 }}>
    <Row between><Text variant="bodySMedium" style={{ flex: 1 }}>{task.title}</Text><View style={{ paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.primary50 }}><Text variant="captionMedium" color={colors.primary700}>+{num(task.hours ?? 1)} giờ TNV</Text></View></Row>
    <Row gap={8}><PackageCheck size={16} color={colors.primary500} /><Text variant="caption" style={{ flex: 1 }}>{task.meals} suất ăn</Text><Text variant="caption" color={colors.textSecondary}>{num(task.distanceKm)} km</Text></Row>
    <View style={{ gap: 5 }}>
      <Row gap={7}><MapPin size={14} color={colors.primary500} /><Text variant="caption" color={colors.textSecondary} style={{ flex: 1 }} numberOfLines={1}>Lấy: {task.fromAddress || task.store?.address || task.store?.name || 'Cửa hàng'}</Text></Row>
      <Row gap={7}><MapPin size={14} color={colors.accent500} /><Text variant="caption" color={colors.textSecondary} style={{ flex: 1 }} numberOfLines={1}>Giao: {task.toAddress || task.toName || 'Điểm nhận'}</Text></Row>
    </View>
    <Row between><Row gap={5}><Clock3 size={14} color={colors.textSecondary} /><Text variant="caption" color={colors.textSecondary}>{task.pickupTime || dateVN(task.completedAt || task.createdAt)}</Text></Row><Text variant="captionMedium" color={colors.primary700}>Đã hoàn thành</Text></Row>
  </Card>;
}

export default function VolunteerHistory() {
  const [filter, setFilter] = useState<'tháng' | 'tất cả'>('tháng');
  const tasksQuery = useQuery({ queryKey: ['volunteer-tasks', 'history'], queryFn: async () => (await api.get<VolunteerTask[]>('/tasks', { params: { status: 'done', mine: 1 } })).data });
  const statsQuery = useQuery({ queryKey: ['volunteer-task-stats'], queryFn: async () => (await api.get<VolunteerTaskStats>('/tasks/stats')).data });
  const tasks = useMemo(() => {
    const all = tasksQuery.data ?? [];
    if (filter === 'tất cả') return all;
    const now = new Date();
    return all.filter((task) => { const d = new Date(task.completedAt || task.createdAt); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); });
  }, [tasksQuery.data, filter]);
  const refresh = () => Promise.all([tasksQuery.refetch(), statsQuery.refetch()]);
  const error = tasksQuery.error ?? statsQuery.error;
  return <Screen scroll contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 12 }} refreshControl={<RefreshControl refreshing={tasksQuery.isRefetching || statsQuery.isRefetching} onRefresh={refresh} tintColor={colors.primary500} colors={[colors.primary500]} />}>
    <Text variant="h1">Lịch sử nhiệm vụ</Text>
    <Row gap={8}><Chip label="Tháng này" selected={filter === 'tháng'} onPress={() => setFilter('tháng')} /><Chip label="Tất cả" selected={filter === 'tất cả'} onPress={() => setFilter('tất cả')} /></Row>
    <Card style={{ paddingVertical: 12 }}><Row between>
      {[['nhiệm vụ', statsQuery.data?.tasks], ['suất ăn', statsQuery.data?.meals], ['giờ tình nguyện', statsQuery.data?.hours]].map(([label, value]) => <View key={String(label)} style={{ flex: 1, alignItems: 'center', gap: 2 }}><Text variant="h3" color={colors.primary700}>{value === undefined ? '—' : num(value as number)}</Text><Text variant="caption" color={colors.textSecondary} center>{label}</Text></View>)}
    </Row></Card>
    {tasksQuery.isLoading || statsQuery.isLoading ? <Loading style={{ minHeight: 120 }} /> : null}
    {error ? <Card style={{ gap: 10, alignItems: 'center' }}><Text color={colors.error} center>{errorMessage(error)}</Text><Button label="Thử lại" size="S" variant="secondary" onPress={refresh} /></Card> : null}
    {!tasksQuery.isLoading && !error && tasks.length === 0 ? <Card style={{ paddingVertical: 24, alignItems: 'center' }}><Text variant="bodyS" color={colors.textSecondary}>Chưa có nhiệm vụ hoàn thành trong khoảng thời gian này.</Text></Card> : null}
    {tasks.map((task) => <HistoryCard key={task._id} task={task} />)}
  </Screen>;
}
