import { View } from 'react-native';
import { router } from 'expo-router';
import { Bell, Clock3, HeartHandshake, MapPin, PackageCheck } from 'lucide-react-native';
import { Card, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { colors } from '@/theme';

const today = [
  { icon: HeartHandshake, title: 'Cảm ơn bạn đã hoàn thành nhiệm vụ!', detail: '18 suất ăn đã được trao tới người nhận.', time: '12 phút trước', unread: true },
  { icon: PackageCheck, title: 'Có nhiệm vụ mới gần bạn', detail: 'Tiệm Bánh Sông Hàn · 2,4 km', time: '1 giờ trước', unread: true },
  { icon: MapPin, title: 'Nhắc lịch giao hàng', detail: 'Bạn có nhiệm vụ lúc 19:30 hôm nay.', time: '3 giờ trước', unread: false },
];
const week = [{ icon: Clock3, title: 'Bạn đạt mốc 40 giờ tình nguyện', detail: 'Chứng nhận của bạn đã sẵn sàng.', time: 'Thứ Hai', unread: false }];

export default function VolunteerNotifications() {
  return <Screen header={<TopAppBar title="Thông báo" onBack={() => router.back()} />} scroll contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 8 }}>
    <Text variant="bodySMedium" style={{ paddingVertical: 8 }}>Hôm nay</Text>
    {today.map((item) => <NotificationCard key={item.title} {...item} />)}
    <Text variant="bodySMedium" style={{ paddingTop: 12, paddingBottom: 8 }}>Tuần này</Text>
    {week.map((item) => <NotificationCard key={item.title} {...item} />)}
  </Screen>;
}

function NotificationCard({ icon: Icon, title, detail, time, unread }: (typeof today)[number]) {
  return <Card style={{ padding: 14, borderRadius: 12 }}><Row gap={12} style={{ alignItems: 'flex-start' }}>
    <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary50 }}><Icon size={19} color={colors.primary500} /></View>
    <View style={{ flex: 1, gap: 3 }}><Row gap={6} style={{ alignItems: 'flex-start' }}><Text variant="bodySMedium" style={{ flex: 1 }}>{title}</Text>{unread && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.info, marginTop: 6 }} />}</Row><Text variant="caption" color={colors.textSecondary}>{detail}</Text><Text variant="caption" color={colors.textTertiary}>{time}</Text></View>
  </Row></Card>;
}
