import { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Camera, Image as ImageIcon, Minus, Plus, Tag } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Bag } from '@/api/types';
import { Button, Chip, Footer, Input, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { colors, radius } from '@/theme';
import { money, num, percentOff } from '@/utils/format';

const CATEGORIES = ['Bánh ngọt', 'Bánh mì', 'Cơm', 'Đồ uống'] as const;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const AVG_KG_PER_BAG = 0.75;

function digitsOnly(value: string) {
  return value.replace(/[^\d]/g, '');
}

function formatMoneyInput(digits: string) {
  if (!digits) return '';
  return Number(digits).toLocaleString('vi-VN').replace(/,/g, '.');
}

function roundToThousand(value: number) {
  return Math.max(1000, Math.round(value / 1000) * 1000);
}

async function uploadBagImage(uri: string) {
  const filename = uri.split('/').pop() || `bag-${Date.now()}.jpg`;
  const match = /\.(\w+)$/.exec(filename);
  const ext = match ? match[1].toLowerCase() : 'jpg';
  const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';

  const formData = new FormData();
  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
    formData.append('file', blob, filename);
  } else {
    formData.append('file', { uri, name: filename, type: mime } as unknown as Blob);
  }

  const res = await api.post<{ url: string }>('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.url;
}

export default function StoreBagCreateScreen() {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [originalDigits, setOriginalDigits] = useState('');
  const [priceDigits, setPriceDigits] = useState('');
  const [quantity, setQuantity] = useState(8);
  const [pickupStart, setPickupStart] = useState('19:00');
  const [pickupEnd, setPickupEnd] = useState('21:00');
  const [imageUri, setImageUri] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [uploading, setUploading] = useState(false);

  const queryClient = useQueryClient();

  const originalPrice = originalDigits ? Number(originalDigits) : 0;
  const salePrice = priceDigits ? Number(priceDigits) : 0;

  const priceHint = useMemo(() => {
    if (originalPrice > 0 && salePrice > originalPrice) {
      return {
        text: 'Giá bán nên thấp hơn giá trị gốc để hấp dẫn khách hàng',
        bg: colors.errorBg,
        color: colors.error,
      };
    }
    if (originalPrice > 0) {
      const min = roundToThousand(originalPrice * (1 / 3));
      const max = roundToThousand(originalPrice * 0.42);
      if (salePrice > 0 && salePrice <= originalPrice) {
        const pct = percentOff(salePrice, originalPrice);
        return {
          text: `Giảm ${pct}% · Giá gợi ý ${money(min).replace('đ', '')} – ${money(max)}`,
          bg: colors.primary50,
          color: colors.primary700,
        };
      }
      return {
        text: `Giá gợi ý ${money(min).replace('đ', '')} – ${money(max)} (giảm ~60%)`,
        bg: colors.primary50,
        color: colors.primary700,
      };
    }
    return {
      text: 'Gợi ý: đặt giá bán khoảng 33% – 42% giá trị gốc',
      bg: colors.primary50,
      color: colors.primary700,
    };
  }, [originalPrice, salePrice]);

  const pickImage = async (fromCamera: boolean) => {
    try {
      if (fromCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Cần quyền camera', 'Vui lòng cho phép truy cập camera để chụp ảnh túi.');
          return;
        }
      }
      const result = fromCamera
        ? await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
          });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (asset.fileSize && asset.fileSize > 8 * 1024 * 1024) {
        setFormError('Ảnh cần nhỏ hơn 8 MB.');
        return;
      }
      setImageUri(asset.uri);
      setFormError(undefined);
    } catch (error) {
      setFormError(errorMessage(error));
    }
  };

  const openImageOptions = () => {
    if (Platform.OS === 'web') {
      pickImage(false);
      return;
    }
    Alert.alert('Thêm ảnh túi', 'Chọn nguồn ảnh minh họa cho túi bất ngờ.', [
      { text: 'Đóng', style: 'cancel' },
      ...(imageUri ? [{ text: 'Xóa ảnh', style: 'destructive' as const, onPress: () => setImageUri(undefined) }] : []),
      { text: 'Chụp ảnh', onPress: () => pickImage(true) },
      { text: 'Chọn từ thư viện', onPress: () => pickImage(false) },
    ]);
  };

  const createMutation = useMutation({
    mutationFn: async (body: {
      title: string;
      category: string;
      price: number;
      originalPrice?: number;
      quantity: number;
      pickupStart: string;
      pickupEnd: string;
      weightKg: number;
      image?: string;
    }) => (await api.post<Bag>('/stores/mine/bags', body)).data,
    onSuccess: async (created) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['store-bags'] }),
        queryClient.invalidateQueries({ queryKey: ['store-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['bags'] }),
      ]);
      router.replace({
        pathname: '/store/bag-success',
        params: {
          bagId: created._id,
          title: created.title,
          category: created.category ?? category,
          price: String(created.price),
          originalPrice: created.originalPrice ? String(created.originalPrice) : '',
          quantity: String(created.quantity),
          pickupStart: created.pickupStart ?? pickupStart,
          pickupEnd: created.pickupEnd ?? pickupEnd,
          image: created.image ?? '',
        },
      });
    },
    onError: (error) => Alert.alert('Không thể đăng túi', errorMessage(error)),
  });

  const submit = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return setFormError('Vui lòng nhập tên túi.');
    if (!salePrice || salePrice <= 0) return setFormError('Vui lòng nhập giá bán lớn hơn 0.');
    if (originalPrice > 0 && originalPrice < salePrice) {
      return setFormError('Giá trị gốc phải lớn hơn hoặc bằng giá bán.');
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return setFormError('Số túi đăng bán phải lớn hơn 0.');
    }
    const start = pickupStart.trim();
    const end = pickupEnd.trim();
    if (!TIME_RE.test(start) || !TIME_RE.test(end)) {
      return setFormError('Khung giờ nhận cần đúng định dạng HH:mm (ví dụ 19:00).');
    }
    if (start >= end) {
      return setFormError('Giờ kết thúc phải sau giờ bắt đầu.');
    }

    setFormError(undefined);
    let uploadedUrl: string | undefined;
    if (imageUri) {
      try {
        setUploading(true);
        uploadedUrl = await uploadBagImage(imageUri);
      } catch (error) {
        setUploading(false);
        Alert.alert('Không tải được ảnh', errorMessage(error));
        return;
      }
      setUploading(false);
    }

    createMutation.mutate({
      title: trimmedTitle,
      category,
      price: salePrice,
      ...(originalPrice > 0 ? { originalPrice } : {}),
      quantity,
      pickupStart: start,
      pickupEnd: end,
      weightKg: AVG_KG_PER_BAG,
      ...(uploadedUrl ? { image: uploadedUrl } : {}),
    });
  };

  const busy = uploading || createMutation.isPending;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        bg={colors.surface}
        scroll
        header={<TopAppBar title="Tạo túi bất ngờ" />}
        contentStyle={{ paddingTop: 4, paddingBottom: 16, gap: 12 }}
        footer={
          <Footer style={{ backgroundColor: colors.surface, paddingBottom: 12 }}>
            <Button label="Đăng túi bất ngờ" loading={busy} onPress={submit} />
          </Footer>
        }
      >
        <Row gap={10}>
          <Pressable
            onPress={openImageOptions}
            style={{
              width: 80,
              height: 80,
              borderRadius: radius.md,
              backgroundColor: colors.primary50,
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              gap: 6,
            }}
          >
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={{ width: 80, height: 80 }} resizeMode="cover" />
            ) : (
              <>
                <ImageIcon size={24} color={colors.primary500} strokeWidth={2} />
                <Text variant="caption" color={colors.primary700}>
                  Ảnh túi
                </Text>
              </>
            )}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thêm ảnh túi"
            onPress={openImageOptions}
            style={({ pressed }) => ({
              width: 80,
              height: 80,
              borderRadius: radius.md,
              backgroundColor: colors.primary50,
              borderWidth: 1.5,
              borderStyle: 'dashed',
              borderColor: colors.primary500,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <Camera size={24} color={colors.primary500} strokeWidth={2} />
          </Pressable>
        </Row>

        <Input
          label="Tên túi"
          value={title}
          onChangeText={(value) => {
            setTitle(value);
            setFormError(undefined);
          }}
          placeholder="Túi bất ngờ bánh ngọt"
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 6, paddingRight: 4 }}
        >
          {CATEGORIES.map((item) => (
            <Chip
              key={item}
              label={item}
              selected={category === item}
              onPress={() => setCategory(item)}
              style={{ paddingHorizontal: 12, height: 36 }}
            />
          ))}
        </ScrollView>

        <Row gap={12}>
          <Input
            label="Giá trị gốc"
            value={formatMoneyInput(originalDigits)}
            onChangeText={(value) => {
              setOriginalDigits(digitsOnly(value));
              setFormError(undefined);
            }}
            keyboardType="number-pad"
            placeholder="120.000"
            right={
              <Text variant="body" color={colors.textSecondary}>
                đ
              </Text>
            }
            containerStyle={{ flex: 1 }}
          />
          <Input
            label="Giá bán"
            value={formatMoneyInput(priceDigits)}
            onChangeText={(value) => {
              setPriceDigits(digitsOnly(value));
              setFormError(undefined);
            }}
            keyboardType="number-pad"
            placeholder="45.000"
            right={
              <Text variant="body" color={colors.textSecondary}>
                đ
              </Text>
            }
            containerStyle={{ flex: 1 }}
          />
        </Row>

        <Row
          gap={6}
          style={{
            backgroundColor: priceHint.bg,
            borderRadius: 10,
            paddingHorizontal: 12,
            paddingVertical: 8,
          }}
        >
          <Tag size={16} color={priceHint.color} strokeWidth={2} />
          <Text variant="captionMedium" color={priceHint.color} style={{ flex: 1 }}>
            {priceHint.text}
          </Text>
        </Row>

        <Row
          gap={12}
          style={{
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 14,
            paddingHorizontal: 14,
            paddingVertical: 10,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text variant="bodySMedium">Số túi đăng bán</Text>
            <Text variant="caption" color={colors.textSecondary}>
              Dự kiến cứu ~{num(quantity * AVG_KG_PER_BAG)} kg đồ ăn
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Giảm số lượng"
            disabled={quantity <= 1}
            onPress={() => setQuantity((q) => Math.max(1, q - 1))}
            style={({ pressed }) => ({
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: quantity <= 1 ? 0.45 : pressed ? 0.7 : 1,
            })}
          >
            <Minus size={16} color={colors.text} strokeWidth={2} />
          </Pressable>

          <Text variant="h3" style={{ minWidth: 24, textAlign: 'center' }}>
            {quantity}
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tăng số lượng"
            onPress={() => setQuantity((q) => q + 1)}
            style={({ pressed }) => ({
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: colors.primary500,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <Plus size={16} color={colors.onPrimary} strokeWidth={2} />
          </Pressable>
        </Row>

        <Row gap={12}>
          <Input
            label="Nhận từ"
            value={pickupStart}
            onChangeText={(value) => {
              setPickupStart(value);
              setFormError(undefined);
            }}
            placeholder="19:00"
            maxLength={5}
            keyboardType="numbers-and-punctuation"
            containerStyle={{ flex: 1 }}
          />
          <Input
            label="Đến"
            value={pickupEnd}
            onChangeText={(value) => {
              setPickupEnd(value);
              setFormError(undefined);
            }}
            placeholder="21:00"
            maxLength={5}
            keyboardType="numbers-and-punctuation"
            containerStyle={{ flex: 1 }}
          />
        </Row>

        {formError ? (
          <Text variant="caption" color={colors.error}>
            {formError}
          </Text>
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

