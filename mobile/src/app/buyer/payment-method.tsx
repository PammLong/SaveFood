import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Banknote, CreditCard, QrCode, Smartphone, WalletCards } from 'lucide-react-native';
import { Button, Card, Radio, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { useCheckout } from '@/context/checkout';
import type { PaymentMethod } from '@/context/checkout';
import { colors, radius } from '@/theme';

type MethodOption = {
  id: PaymentMethod;
  title: string;
  description: string;
  icon: typeof Banknote;
};

const METHODS: { heading: string; options: MethodOption[] }[] = [
  {
    heading: 'Ví điện tử',
    options: [
      { id: 'momo', title: 'Ví MoMo', description: 'Số dư: 1.250.000đ · demo', icon: WalletCards },
      { id: 'zalopay', title: 'ZaloPay', description: 'Liên kết ví ZaloPay · demo', icon: Smartphone },
    ],
  },
  {
    heading: 'Thẻ & ngân hàng',
    options: [
      { id: 'visa', title: 'Thẻ Visa', description: '•••• 4417 · thẻ demo', icon: CreditCard },
      { id: 'qr', title: 'Chuyển khoản QR', description: 'Quét mã bằng ứng dụng ngân hàng · demo', icon: QrCode },
    ],
  },
  {
    heading: 'Khác',
    options: [
      { id: 'cash', title: 'Tiền mặt khi nhận', description: 'Trả trực tiếp tại cửa hàng', icon: Banknote },
    ],
  },
];

export default function PaymentMethodScreen() {
  const { paymentMethod, setPaymentMethod, savedCard } = useCheckout();

  const chooseMethod = (method: PaymentMethod) => {
    setPaymentMethod(method);
    router.back();
  };

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 18 }}
      header={<TopAppBar title="Thanh toán" onBack={() => router.back()} />}
    >
      {METHODS.map(({ heading, options }) => (
        <View key={heading} style={{ gap: 10 }}>
          <Text variant="bodyS" color={colors.textSecondary}>{heading}</Text>
          {options.map(({ id, title, description, icon: Icon }) => {
            const selected = paymentMethod === id;
            const details = id === 'visa' && savedCard
              ? `•••• ${savedCard.last4} · Hết hạn ${savedCard.expiry}`
              : description;
            return (
              <Pressable key={id} accessibilityRole="button" onPress={() => chooseMethod(id)}>
                <Card style={{ padding: 12, borderColor: selected ? colors.primary500 : colors.border, backgroundColor: selected ? colors.primary50 : colors.surface }}>
                  <Row gap={10}>
                    <View style={{ width: 40, height: 40, borderRadius: radius.md, backgroundColor: id === 'momo' ? '#D90B86' : id === 'zalopay' ? '#0878E8' : id === 'cash' ? colors.accent500 : colors.primary700, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon size={20} color={colors.onPrimary} />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text variant="bodySMedium">{id === 'visa' && savedCard ? `Thẻ Visa •••• ${savedCard.last4}` : title}</Text>
                      <Text variant="caption" color={colors.textSecondary}>{details}</Text>
                    </View>
                    <Radio checked={selected} />
                  </Row>
                </Card>
              </Pressable>
            );
          })}
        </View>
      ))}

      <Button
        label="+ Thêm thẻ mới"
        variant="secondary"
        onPress={() => router.push('/buyer/add-card')}
      />

      <Card style={{ backgroundColor: colors.infoBg, borderColor: colors.infoBg }}>
        <Text variant="caption" color={colors.textSecondary}>
          Ví, thẻ và QR hiện chỉ là lựa chọn mô phỏng. Đơn demo vẫn được tạo với phương thức tiền mặt khi nhận.
        </Text>
      </Card>
    </Screen>
  );
}
