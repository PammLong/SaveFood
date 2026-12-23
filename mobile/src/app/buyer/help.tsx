import { useMemo, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import {
  ChevronDown,
  ChevronUp,
  CircleHelp,
  CreditCard,
  MessageCircle,
  PackageCheck,
  Phone,
  Search,
  ShoppingBag,
  UserRound,
} from 'lucide-react-native';
import { Button, Card, Input, Screen, Text, TopAppBar } from '@/components/ui';
import { colors } from '@/theme';

const TOPICS = [
  { id: 'orders', title: 'Đơn hàng', icon: ShoppingBag },
  { id: 'payment', title: 'Thanh toán', icon: CreditCard },
  { id: 'pickup', title: 'Nhận túi', icon: PackageCheck },
  { id: 'account', title: 'Tài khoản', icon: UserRound },
] as const;

const FAQS = [
  {
    id: 'bags',
    category: 'orders',
    question: 'Túi bất ngờ là gì?',
    answer: 'Đó là các phần thực phẩm còn dư trong ngày từ cửa hàng. Nội dung từng túi có thể khác nhau và được mô tả trong chi tiết túi.',
  },
  {
    id: 'cancel',
    category: 'orders',
    question: 'Làm sao để xem hoặc hủy đơn hàng?',
    answer: 'Mở mục Đơn hàng, chọn đơn cần xem và làm theo các thao tác đang khả dụng trên màn chi tiết đơn.',
  },
  {
    id: 'pay',
    category: 'payment',
    question: 'FoodSave hỗ trợ những phương thức nào?',
    answer: 'Đơn demo hiện được tạo với phương thức tiền mặt khi nhận. Các lựa chọn ví, QR và thẻ trong giao diện chưa xử lý thanh toán thật.',
  },
  {
    id: 'pickup',
    category: 'pickup',
    question: 'Tôi nhận túi ở đâu và khi nào?',
    answer: 'Địa chỉ cửa hàng và khung giờ nhận được hiển thị trong chi tiết đơn hàng. Hãy đưa mã nhận hàng cho cửa hàng khi đến.',
  },
  {
    id: 'issue',
    category: 'orders',
    question: 'Tôi cần báo vấn đề với đơn hàng ở đâu?',
    answer: 'Mở chi tiết đơn hàng và chọn mục báo cáo vấn đề để gửi mô tả cho cửa hàng.',
  },
  {
    id: 'profile',
    category: 'account',
    question: 'Làm sao cập nhật thông tin cá nhân?',
    answer: 'Vào Hồ sơ cá nhân, chọn Chỉnh sửa hồ sơ. Họ tên, số điện thoại, ngày sinh và giới tính được lưu vào tài khoản.',
  },
];

export default function BuyerHelp() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>();
  const [expanded, setExpanded] = useState<string>();

  const visibleFaqs = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('vi');
    return FAQS.filter((faq) => {
      const matchesCategory = !category || faq.category === category;
      const matchesSearch = !query || `${faq.question} ${faq.answer}`.toLocaleLowerCase('vi').includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [category, search]);

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 18 }}
      header={<TopAppBar title="Trợ giúp & FAQ" onBack={() => router.back()} />}
    >
      <Input
        value={search}
        onChangeText={setSearch}
        placeholder="Tìm câu hỏi..."
        left={<Search size={18} color={colors.textTertiary} />}
      />

      <View style={{ gap: 10 }}>
        <Text variant="h3">Chủ đề hỗ trợ</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {TOPICS.map(({ id, title, icon: Icon }) => {
            const active = category === id;
            return (
              <Pressable key={id} onPress={() => setCategory(active ? undefined : id)} style={{ width: '47%' }}>
                <Card style={{ minHeight: 88, justifyContent: 'center', alignItems: 'center', gap: 7, borderColor: active ? colors.primary500 : colors.border, backgroundColor: active ? colors.primary50 : colors.surface }}>
                  <Icon size={22} color={colors.primary700} />
                  <Text variant="captionMedium" color={colors.primary700}>{title}</Text>
                </Card>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <Text variant="h3">Câu hỏi thường gặp</Text>
        {visibleFaqs.length ? visibleFaqs.map((faq) => {
          const isOpen = expanded === faq.id;
          return (
            <Card key={faq.id} style={{ padding: 0, overflow: 'hidden' }}>
              <Pressable
                onPress={() => setExpanded(isOpen ? undefined : faq.id)}
                style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12 }}
              >
                <CircleHelp size={18} color={colors.primary500} />
                <Text variant="bodySMedium" style={{ flex: 1 }}>{faq.question}</Text>
                {isOpen ? <ChevronUp size={18} color={colors.textSecondary} /> : <ChevronDown size={18} color={colors.textSecondary} />}
              </Pressable>
              {isOpen ? (
                <View style={{ paddingHorizontal: 14, paddingBottom: 14 }}>
                  <View style={{ height: 1, backgroundColor: colors.border, marginBottom: 10 }} />
                  <Text variant="bodyS" color={colors.textSecondary}>{faq.answer}</Text>
                </View>
              ) : null}
            </Card>
          );
        }) : (
          <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 22 }}>
            <Search size={24} color={colors.textTertiary} />
            <Text variant="bodySMedium">Không tìm thấy câu hỏi</Text>
            <Text variant="caption" color={colors.textSecondary}>Thử từ khóa hoặc chủ đề khác.</Text>
          </Card>
        )}
      </View>

      <View style={{ gap: 10 }}>
        <Text variant="h3">Bạn vẫn cần hỗ trợ?</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button
            label="Chat CSKH"
            icon={MessageCircle}
            size="S"
            full={false}
            style={{ flex: 1, minHeight: 50 }}
            onPress={() => Alert.alert('Chat CSKH', 'Kênh chat hỗ trợ chưa được kết nối trong bản demo.')}
          />
          <Button
            label="Gọi hỗ trợ"
            icon={Phone}
            variant="secondary"
            size="S"
            full={false}
            style={{ flex: 1, minHeight: 50 }}
            onPress={() => Alert.alert('Gọi hỗ trợ', 'Số hotline chưa được cấu hình trong bản demo.')}
          />
        </View>
      </View>

      <Text variant="caption" color={colors.textTertiary} center>
        Nội dung FAQ mẫu trong ứng dụng; chưa có dịch vụ FAQ hoặc hỗ trợ trực tiếp từ máy chủ.
      </Text>
    </Screen>
  );
}
