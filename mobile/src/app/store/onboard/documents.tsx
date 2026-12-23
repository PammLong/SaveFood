import { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Check, FilePlus2, ImagePlus } from 'lucide-react-native';
import { errorMessage } from '@/api/client';
import { Button, Checkbox, Footer, Screen, Text, TopAppBar } from '@/components/ui';
import { colors, radius } from '@/theme';

type PdfDocument = 'license' | 'foodSafety';
type PhotoSlot = 'identityFront' | 'identityBack' | 'storefront' | 'counter';

const DOCUMENT_TITLES: Record<PdfDocument, string> = {
  license: 'Giấy phép kinh doanh',
  foodSafety: 'Chứng nhận an toàn thực phẩm',
};

const PHOTO_TITLES: Record<PhotoSlot, string> = {
  identityFront: 'Mặt trước CCCD',
  identityBack: 'Mặt sau CCCD',
  storefront: 'Mặt tiền',
  counter: 'Quầy bánh',
};

function Stepper() {
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[0, 1, 2].map((step) => (
          <View key={step} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: step < 2 ? colors.primary500 : colors.border }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        <Text variant="captionMedium" color={colors.primary500}>Bước 2/3</Text>
        <Text variant="caption" color={colors.textSecondary}>· Giấy tờ pháp lý</Text>
      </View>
    </View>
  );
}

export default function StoreDocumentsScreen() {
  const [pdfs, setPdfs] = useState<Record<PdfDocument, boolean>>({ license: false, foodSafety: false });
  const [photos, setPhotos] = useState<Partial<Record<PhotoSlot, string>>>({});
  const [committed, setCommitted] = useState(false);
  const [formError, setFormError] = useState<string>();

  const choosePdfMock = (document: PdfDocument) => {
    const title = DOCUMENT_TITLES[document];
    Alert.alert(
      title,
      'Trình chọn và tải PDF chưa được kết nối. Có thể dùng tệp mẫu trong phiên demo.',
      [
        { text: 'Đóng', style: 'cancel' },
        ...(pdfs[document] ? [{ text: 'Gỡ tệp', onPress: () => setPdfs((current) => ({ ...current, [document]: false })) }] : []),
        { text: 'Dùng tệp mẫu', onPress: () => setPdfs((current) => ({ ...current, [document]: true })) },
      ],
    );
  };

  const choosePhoto = async (slot: PhotoSlot) => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
        setFormError('Ảnh cần nhỏ hơn 5 MB.');
        return;
      }
      setPhotos((current) => ({ ...current, [slot]: asset.uri }));
      setFormError(undefined);
    } catch (error) {
      setFormError(errorMessage(error));
    }
  };

  const submit = () => {
    if (!pdfs.license || !pdfs.foodSafety) {
      setFormError('Vui lòng đính kèm giấy phép kinh doanh và chứng nhận ATTP.');
      return;
    }
    if (!photos.identityFront || !photos.identityBack) {
      setFormError('Vui lòng chọn ảnh mặt trước và mặt sau CCCD.');
      return;
    }
    if (!photos.storefront || !photos.counter) {
      setFormError('Vui lòng chọn ảnh mặt tiền và quầy cửa hàng.');
      return;
    }
    if (!committed) {
      setFormError('Vui lòng xác nhận cam kết an toàn thực phẩm.');
      return;
    }
    setFormError(undefined);
    router.replace({
      pathname: '/store/onboard/pending',
      params: { submittedAt: new Date().toISOString() },
    });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        scroll
        header={<TopAppBar title="Xác minh cửa hàng" onBack={() => router.back()} />}
        contentStyle={{ paddingTop: 4, paddingBottom: 20, gap: 12 }}
        footer={
          <Footer style={{ backgroundColor: colors.surface }}>
            <Button label="Gửi hồ sơ" onPress={submit} />
          </Footer>
        }
      >
        <Stepper />
        <Text variant="bodyS" color={colors.textSecondary}>
          Tải lên giấy tờ để FoodSave xác minh cửa hàng của bạn đảm bảo an toàn thực phẩm.
        </Text>

        {(Object.keys(DOCUMENT_TITLES) as PdfDocument[]).map((document) => {
          const selected = pdfs[document];
          return (
            <Pressable
              key={document}
              onPress={() => choosePdfMock(document)}
              style={{
                minHeight: 66,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: 12,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: selected ? colors.primary500 : colors.border,
                backgroundColor: selected ? colors.primary50 : colors.surface,
              }}
            >
              <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
                {selected ? <Text variant="captionMedium" color={colors.primary700}>PDF</Text> : <FilePlus2 size={20} color={colors.primary500} />}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodySMedium">{DOCUMENT_TITLES[document]}</Text>
                <Text variant="caption" color={colors.textSecondary}>
                  {selected ? 'Tệp mẫu đã chọn · chưa tải lên' : 'Chạm để chọn tệp PDF (demo)'}
                </Text>
              </View>
              {selected ? (
                <View style={{ width: 24, height: 24, borderRadius: radius.md, backgroundColor: colors.primary500, alignItems: 'center', justifyContent: 'center' }}>
                  <Check size={15} color={colors.onPrimary} />
                </View>
              ) : null}
            </Pressable>
          );
        })}

        <View style={{ gap: 8 }}>
          <Text variant="bodySMedium">CCCD của chủ cửa hàng</Text>
          <Pressable
            onPress={() => choosePhoto(!photos.identityFront ? 'identityFront' : !photos.identityBack ? 'identityBack' : 'identityFront')}
            style={{
              minHeight: 111,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              paddingVertical: 18,
              borderRadius: radius.md,
              borderWidth: 1.5,
              borderStyle: 'dashed',
              borderColor: colors.primary500,
              backgroundColor: colors.bg,
            }}
          >
            <Camera size={24} color={colors.primary500} />
            <Text variant="bodySMedium" color={colors.primary500}>
              {!photos.identityFront ? 'Chọn ảnh mặt trước CCCD' : !photos.identityBack ? 'Chọn ảnh mặt sau CCCD' : 'Thay ảnh CCCD'}
            </Text>
            <Text variant="caption" color={colors.textTertiary}>
              JPG, PNG · tối đa 5 MB · {Number(!!photos.identityFront) + Number(!!photos.identityBack)}/2 ảnh
            </Text>
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['identityFront', 'identityBack'] as const).map((slot) => (
              <PhotoPreview key={slot} slot={slot} uri={photos[slot]} onPress={() => choosePhoto(slot)} />
            ))}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Text variant="bodySMedium">Ảnh mặt tiền cửa hàng</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {(['storefront', 'counter'] as const).map((slot) => (
              <PhotoPreview key={slot} slot={slot} uri={photos[slot]} onPress={() => choosePhoto(slot)} />
            ))}
          </View>
        </View>

        <Pressable onPress={() => setCommitted((value) => !value)} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
          <Checkbox checked={committed} />
          <Text variant="bodyS" style={{ flex: 1 }}>
            Tôi cam kết đồ ăn đăng bán còn hạn sử dụng và đảm bảo vệ sinh.
          </Text>
        </Pressable>

        <Text variant="caption" color={colors.textTertiary}>
          Tệp PDF mẫu và ảnh chỉ hiển thị trong phiên này; máy chủ chưa có dịch vụ tải/lưu giấy tờ.
        </Text>
        {formError ? <Text variant="caption" color={colors.error}>{formError}</Text> : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

function PhotoPreview({ slot, uri, onPress }: { slot: PhotoSlot; uri?: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        width: 80,
        height: 80,
        borderRadius: radius.md,
        overflow: 'hidden',
        backgroundColor: colors.primary50,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {uri ? (
        <Image source={{ uri }} style={{ width: 80, height: 80 }} />
      ) : (
        <>
          <ImagePlus size={21} color={colors.primary500} />
          <Text variant="caption" color={colors.primary700}>{PHOTO_TITLES[slot]}</Text>
        </>
      )}
    </Pressable>
  );
}
