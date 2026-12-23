import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Order } from '@/api/types';
import { Button, Input, Row, Text } from '@/components/ui';
import { colors, radius } from '@/theme';

const VIEWFINDER = 260;

function CornerBrackets() {
  const base = {
    position: 'absolute' as const,
    width: 44,
    height: 44,
    borderColor: colors.primary500,
  };
  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0 }}>
      <View style={[base, { top: 4, left: 4, borderTopWidth: 5, borderLeftWidth: 5, borderTopLeftRadius: 20 }]} />
      <View style={[base, { top: 4, right: 4, borderTopWidth: 5, borderRightWidth: 5, borderTopRightRadius: 20 }]} />
      <View style={[base, { bottom: 4, left: 4, borderBottomWidth: 5, borderLeftWidth: 5, borderBottomLeftRadius: 20 }]} />
      <View style={[base, { bottom: 4, right: 4, borderBottomWidth: 5, borderRightWidth: 5, borderBottomRightRadius: 20 }]} />
    </View>
  );
}

export default function StoreOrderScanScreen() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const queryClient = useQueryClient();
  const [permission, requestPermission] = useCameraPermissions();
  const [manualOpen, setManualOpen] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [scanError, setScanError] = useState<string>();
  const scanLock = useRef(false);
  const scanLine = useRef(new Animated.Value(0)).current;

  const ordersQuery = useQuery({
    queryKey: ['store-orders'],
    queryFn: async () => (await api.get<Order[]>('/orders')).data,
  });

  const waitingOrders = (ordersQuery.data ?? []).filter(
    (o) => o.status === 'pending' || o.status === 'ready',
  );

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLine, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scanLine, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [scanLine]);

  const verifyMutation = useMutation({
    mutationFn: async (code: string) =>
      (await api.post<Order>('/orders/verify-pickup', { code })).data,
    onSuccess: async (order) => {
      setManualOpen(false);
      setScanError(undefined);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['store-orders'] }),
        queryClient.invalidateQueries({ queryKey: ['store-order', order._id] }),
        queryClient.invalidateQueries({ queryKey: ['store-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['store-bags'] }),
      ]);
      router.replace({
        pathname: '/store/order-success',
        params: {
          orderId: order._id,
          code: order.code,
          pickupCode: order.pickupCode,
          buyerName: order.buyer?.name ?? 'Khách hàng',
          qty: String(order.qty ?? 1),
          total: String(order.total ?? 0),
          completedAt: order.completedAt ?? new Date().toISOString(),
        },
      });
    },
    onError: (error) => {
      const msg = errorMessage(error);
      setScanError(msg);
      if (manualOpen) {
        Alert.alert('Mã không hợp lệ', msg);
      }
      setTimeout(() => {
        scanLock.current = false;
      }, 1500);
    },
  });

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (scanLock.current || verifyMutation.isPending) return;
    scanLock.current = true;
    setScanError(undefined);
    verifyMutation.mutate(data.trim());
  };

  const submitManual = () => {
    const trimmed = manualCode.trim().toUpperCase();
    if (!trimmed) {
      Alert.alert('Thiếu mã nhận hàng', 'Vui lòng nhập mã 6 ký tự trên đơn hàng của khách.');
      return;
    }
    setScanError(undefined);
    verifyMutation.mutate(trimmed);
  };

  const translateY = scanLine.interpolate({
    inputRange: [0, 1],
    outputRange: [28, VIEWFINDER - 32],
  });

  const cameraReady = Platform.OS !== 'web' && !!permission?.granted;

  return (
    <>
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.text }}>
        <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16, gap: 20 }}>
          <Row gap={10}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng màn quét QR"
              onPress={() => router.back()}
              style={({ pressed }) => ({
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: 'rgba(255,255,255,0.15)',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <X size={20} color={colors.onPrimary} strokeWidth={2} />
            </Pressable>
            <Text variant="h3" color={colors.onPrimary}>
              Quét mã nhận hàng
            </Text>
          </Row>

          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 }}>
            <View
              style={{
                width: VIEWFINDER,
                height: VIEWFINDER,
                borderRadius: 24,
                overflow: 'hidden',
                backgroundColor: 'rgba(255,255,255,0.06)',
              }}
            >
              {cameraReady ? (
                <CameraView
                  style={{ width: VIEWFINDER, height: VIEWFINDER }}
                  facing="back"
                  barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                  onBarcodeScanned={handleBarcodeScanned}
                />
              ) : null}

              <CornerBrackets />

              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: 20,
                  width: VIEWFINDER - 40,
                  height: 3,
                  borderRadius: 2,
                  backgroundColor: colors.primary500,
                  shadowColor: colors.primary500,
                  shadowOpacity: 0.85,
                  shadowRadius: 10,
                  shadowOffset: { width: 0, height: 0 },
                  elevation: 4,
                  transform: [{ translateY }],
                }}
              />
            </View>

            <Text
              variant="body"
              color={colors.onPrimary}
              center
              style={{ opacity: 0.9, paddingHorizontal: 12 }}
            >
              Đưa mã QR trên điện thoại của khách vào trong khung
            </Text>

            {scanError ? (
              <View
                style={{
                  backgroundColor: 'rgba(239,68,68,0.18)',
                  borderRadius: radius.md,
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                }}
              >
                <Text variant="captionMedium" color={colors.onPrimary} center>
                  {scanError}
                </Text>
              </View>
            ) : null}

            {Platform.OS !== 'web' && !permission?.granted ? (
              <Pressable
                onPress={requestPermission}
                style={({ pressed }) => ({
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: radius.pill,
                  backgroundColor: 'rgba(255,255,255,0.14)',
                  opacity: pressed ? 0.75 : 1,
                })}
              >
                <Text variant="captionMedium" color={colors.onPrimary}>
                  Bật camera để quét trực tiếp
                </Text>
              </Pressable>
            ) : null}
          </View>

          <Button
            label="Nhập mã thủ công"
            loading={verifyMutation.isPending && !manualOpen}
            style={{
              backgroundColor: colors.primary50,
              borderColor: colors.primary50,
            }}
            variant="secondary"
            onPress={() => {
              const target = orderId
                ? waitingOrders.find((o) => o._id === orderId)
                : undefined;
              if (target && !manualCode) setManualCode(target.pickupCode);
              setManualOpen(true);
            }}
          />
        </View>
      </SafeAreaView>

      <Modal visible={manualOpen} transparent animationType="fade" onRequestClose={() => setManualOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: colors.overlay }}
        >
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: radius.lg,
              padding: 20,
              gap: 14,
            }}
          >
            <Row between>
              <Text variant="h3">Nhập mã nhận hàng</Text>
              <Pressable onPress={() => setManualOpen(false)} hitSlop={8}>
                <X size={22} color={colors.text} />
              </Pressable>
            </Row>

            <Input
              label="Mã nhận hàng (6 ký tự)"
              value={manualCode}
              onChangeText={(value) => {
                setManualCode(value.toUpperCase());
                setScanError(undefined);
              }}
              placeholder="Ví dụ: ABC123"
              autoCapitalize="characters"
              autoCorrect={false}
            />

            {waitingOrders.length > 0 ? (
              <View style={{ gap: 8 }}>
                <Text variant="captionMedium" color={colors.textSecondary}>
                  Đơn đang chờ nhận (chạm để điền nhanh khi demo):
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}
                >
                  {waitingOrders.slice(0, 6).map((item) => (
                    <Pressable
                      key={item._id}
                      onPress={() => setManualCode(item.pickupCode)}
                      style={{
                        borderRadius: radius.pill,
                        borderWidth: 1,
                        borderColor:
                          manualCode.trim() === item.pickupCode
                            ? colors.primary500
                            : colors.border,
                        backgroundColor:
                          manualCode.trim() === item.pickupCode
                            ? colors.primary50
                            : colors.bg,
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                      }}
                    >
                      <Text variant="captionMedium" color={colors.primary700}>
                        #{item.code} · {item.pickupCode}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            <Button
              label="Xác nhận giao túi"
              loading={verifyMutation.isPending}
              onPress={submitManual}
            />
            <Button
              label="Đóng"
              variant="ghost"
              size="S"
              disabled={verifyMutation.isPending}
              onPress={() => setManualOpen(false)}
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

