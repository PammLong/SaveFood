import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { router } from 'expo-router';
import { CreditCard } from 'lucide-react-native';
import { Button, Footer, Input, Screen, Text, TopAppBar } from '@/components/ui';
import { useCheckout } from '@/context/checkout';
import { colors, radius } from '@/theme';

function formatNumber(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 19);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

function formatExpiry(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

export default function AddCard() {
  const { saveCard, setPaymentMethod } = useCheckout();
  const [number, setNumber] = useState('');
  const [holder, setHolder] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [error, setError] = useState('');
  const digits = number.replace(/\D/g, '');

  const submit = () => {
    const month = Number(expiry.slice(0, 2));
    if (digits.length < 13 || digits.length > 19) {
      setError('Số thẻ cần có từ 13 đến 19 chữ số.');
      return;
    }
    if (!holder.trim()) {
      setError('Vui lòng nhập tên chủ thẻ.');
      return;
    }
    if (!/^(\d{2})\/(\d{2})$/.test(expiry) || month < 1 || month > 12) {
      setError('Ngày hết hạn cần theo định dạng MM/YY.');
      return;
    }
    if (!/^\d{3,4}$/.test(cvv)) {
      setError('CVV cần có 3 hoặc 4 chữ số.');
      return;
    }

    saveCard({ holder: holder.trim().toUpperCase(), last4: digits.slice(-4), expiry });
    setPaymentMethod('visa');
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        scroll
        contentStyle={{ paddingTop: 8, paddingBottom: 20, gap: 16 }}
        header={<TopAppBar title="Thêm thẻ mới" onBack={() => router.back()} />}
        footer={
          <Footer style={{ borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg }}>
            <Button label="Lưu thẻ" onPress={submit} />
          </Footer>
        }
      >
        <View style={{ minHeight: 184, borderRadius: radius.xl, padding: 20, overflow: 'hidden', backgroundColor: colors.primary700, justifyContent: 'space-between' }}>
          <View style={{ position: 'absolute', width: 180, height: 180, borderRadius: 90, right: -56, top: -50, backgroundColor: 'rgba(255,255,255,0.12)' }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ width: 36, height: 26, borderRadius: 6, backgroundColor: '#F6D36B' }} />
            <Text variant="h2" color={colors.onPrimary}>VISA</Text>
          </View>
          <View style={{ gap: 16 }}>
            <Text variant="h3" color={colors.onPrimary} style={{ letterSpacing: 2 }}>
              {digits ? `••••  ••••  ••••  ${digits.slice(-4).padStart(4, '•')}` : '••••  ••••  ••••  ••••'}
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="caption" color={colors.primary50}>CHỦ THẺ</Text>
                <Text variant="bodySMedium" color={colors.onPrimary} numberOfLines={1}>{holder.toUpperCase() || 'TÊN CHỦ THẺ'}</Text>
              </View>
              <View style={{ gap: 2 }}>
                <Text variant="caption" color={colors.primary50}>HẾT HẠN</Text>
                <Text variant="bodySMedium" color={colors.onPrimary}>{expiry || 'MM/YY'}</Text>
              </View>
            </View>
          </View>
        </View>

        <Input
          label="Số thẻ"
          value={number}
          onChangeText={(value) => setNumber(formatNumber(value))}
          placeholder="0000 0000 0000 0000"
          keyboardType="number-pad"
          maxLength={23}
          left={<CreditCard size={18} color={colors.textTertiary} />}
        />
        <Input
          label="Tên chủ thẻ"
          value={holder}
          onChangeText={setHolder}
          placeholder="NGUYEN VAN A"
          autoCapitalize="characters"
        />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Input
            label="Ngày hết hạn"
            value={expiry}
            onChangeText={(value) => setExpiry(formatExpiry(value))}
            placeholder="MM/YY"
            keyboardType="number-pad"
            maxLength={5}
            containerStyle={{ flex: 1 }}
          />
          <Input
            label="CVV"
            value={cvv}
            onChangeText={(value) => setCvv(value.replace(/\D/g, '').slice(0, 4))}
            placeholder="•••"
            keyboardType="number-pad"
            maxLength={4}
            secureTextEntry
            containerStyle={{ flex: 1 }}
          />
        </View>

        {error ? <Text variant="caption" color={colors.error}>{error}</Text> : null}
        <Text variant="caption" color={colors.textTertiary}>
          Thông tin thẻ chỉ được mô phỏng trong phiên ứng dụng; số thẻ đầy đủ và CVV không được lưu hoặc gửi lên server.
        </Text>
      </Screen>
    </KeyboardAvoidingView>
  );
}
