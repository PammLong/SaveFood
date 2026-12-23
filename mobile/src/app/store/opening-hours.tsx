import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, ShoppingBag, X } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Store } from '@/api/types';
import { Button, Card, Footer, Input, Loading, Row, Screen, Text, Toggle, TopAppBar } from '@/components/ui';
import { colors, radius, shadow } from '@/theme';

const DAYS = [
  { key: 'T2', label: 'Thứ 2', defaultFrom: '07:00', defaultTo: '21:00', defaultOpen: true },
  { key: 'T3', label: 'Thứ 3', defaultFrom: '07:00', defaultTo: '21:00', defaultOpen: true },
  { key: 'T4', label: 'Thứ 4', defaultFrom: '07:00', defaultTo: '21:00', defaultOpen: true },
  { key: 'T5', label: 'Thứ 5', defaultFrom: '07:00', defaultTo: '21:00', defaultOpen: true },
  { key: 'T6', label: 'Thứ 6', defaultFrom: '07:00', defaultTo: '22:00', defaultOpen: true },
  { key: 'T7', label: 'Thứ 7', defaultFrom: '08:00', defaultTo: '22:00', defaultOpen: true },
  { key: 'CN', label: 'Chủ nhật', defaultFrom: '08:00', defaultTo: '21:00', defaultOpen: false },
] as const;

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

type HoursMap = Record<string, { open: boolean; from: string; to: string }>;

function defaultHoursMap(): HoursMap {
  return Object.fromEntries(
    DAYS.map((d) => [d.key, { open: d.defaultOpen, from: d.defaultFrom, to: d.defaultTo }]),
  );
}

export default function StoreOpeningHoursScreen() {
  const queryClient = useQueryClient();
  const [hours, setHours] = useState<HoursMap>(defaultHoursMap);
  const [defaultStart, setDefaultStart] = useState('19:00');
  const [defaultEnd, setDefaultEnd] = useState('21:00');
  const [hydrated, setHydrated] = useState(false);

  const [editTarget, setEditTarget] = useState<{ mode: 'day'; key: string; label: string } | { mode: 'slot' } | null>(null);
  const [fromDraft, setFromDraft] = useState('');
  const [toDraft, setToDraft] = useState('');
  const [draftError, setDraftError] = useState<string>();

  const storeQuery = useQuery({
    queryKey: ['store-profile'],
    queryFn: async () => (await api.get<Store>('/stores/mine')).data,
  });

  useEffect(() => {
    if (hydrated || !storeQuery.data) return;
    const saved = storeQuery.data.openingHours;
    if (saved && Object.keys(saved).length > 0) {
      setHours((prev) => {
        const next: HoursMap = { ...prev };
        for (const d of DAYS) {
          if (saved[d.key]) {
            next[d.key] = {
              open: !!saved[d.key].open,
              from: saved[d.key].from || d.defaultFrom,
              to: saved[d.key].to || d.defaultTo,
            };
          }
        }
        return next;
      });
    }
    if (storeQuery.data.settings?.defaultPickupStart) {
      setDefaultStart(String(storeQuery.data.settings.defaultPickupStart));
    }
    if (storeQuery.data.settings?.defaultPickupEnd) {
      setDefaultEnd(String(storeQuery.data.settings.defaultPickupEnd));
    }
    setHydrated(true);
  }, [hydrated, storeQuery.data]);

  const saveMutation = useMutation({
    mutationFn: async () =>
      (
        await api.patch<Store>('/stores/mine', {
          openingHours: hours,
          settings: {
            ...(storeQuery.data?.settings ?? {}),
            defaultPickupStart: defaultStart,
            defaultPickupEnd: defaultEnd,
          },
        })
      ).data,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['store-profile'] }),
        queryClient.invalidateQueries({ queryKey: ['store-dashboard'] }),
      ]);
      Alert.alert('Đã lưu', 'Giờ mở cửa của cửa hàng đã được cập nhật.', [
        { text: 'Xong', onPress: () => router.back() },
      ]);
    },
    onError: (error) => Alert.alert('Không thể lưu', errorMessage(error)),
  });

  const openDayEditor = (key: string, label: string) => {
    const slot = hours[key];
    setFromDraft(slot?.from ?? '07:00');
    setToDraft(slot?.to ?? '21:00');
    setDraftError(undefined);
    setEditTarget({ mode: 'day', key, label });
  };

  const openSlotEditor = () => {
    setFromDraft(defaultStart);
    setToDraft(defaultEnd);
    setDraftError(undefined);
    setEditTarget({ mode: 'slot' });
  };

  const applyTimeEdit = () => {
    const f = fromDraft.trim();
    const t = toDraft.trim();
    if (!TIME_RE.test(f) || !TIME_RE.test(t)) {
      setDraftError('Vui lòng nhập đúng định dạng HH:mm (ví dụ 07:00).');
      return;
    }
    if (f >= t) {
      setDraftError('Giờ kết thúc phải sau giờ bắt đầu.');
      return;
    }
    if (editTarget?.mode === 'day') {
      setHours((prev) => ({
        ...prev,
        [editTarget.key]: { ...prev[editTarget.key], from: f, to: t, open: true },
      }));
    } else if (editTarget?.mode === 'slot') {
      setDefaultStart(f);
      setDefaultEnd(t);
    }
    setEditTarget(null);
  };

  return (
    <>
      <Screen
        bg={colors.bg}
        scroll
        header={<TopAppBar title="Giờ mở cửa" />}
        contentStyle={{ paddingTop: 4, paddingBottom: 16, gap: 14 }}
        footer={
          <Footer style={{ backgroundColor: colors.bg, paddingBottom: 12 }}>
            <Button
              label="Lưu giờ mở cửa"
              loading={saveMutation.isPending}
              disabled={storeQuery.isLoading || storeQuery.isError || !storeQuery.data}
              onPress={() => saveMutation.mutate()}
            />
          </Footer>
        }
      >
        {storeQuery.isLoading ? <Loading style={{ minHeight: 200 }} /> : null}
        {storeQuery.isError ? (
          <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
            <Text variant="bodyS" color={colors.error} center>
              {errorMessage(storeQuery.error)}
            </Text>
            <Button
              label="Thử lại"
              size="S"
              variant="secondary"
              full={false}
              onPress={() => storeQuery.refetch()}
            />
          </Card>
        ) : null}

        {!storeQuery.isLoading && !storeQuery.isError && storeQuery.data ? (
          <>
            <Card style={{ padding: 0, borderWidth: 0, overflow: 'hidden', ...shadow.card }}>
              {DAYS.map((day, idx) => {
                const slot = hours[day.key] ?? {
                  open: day.defaultOpen,
                  from: day.defaultFrom,
                  to: day.defaultTo,
                };
                return (
                  <Row
                    key={day.key}
                    gap={10}
                    style={{
                      height: 57,
                      paddingHorizontal: 16,
                      borderBottomWidth: idx === DAYS.length - 1 ? 0 : 1,
                      borderBottomColor: colors.border,
                    }}
                  >
                    <Text variant="bodySMedium" style={{ width: 76 }}>
                      {day.label}
                    </Text>

                    <Pressable
                      onPress={() => openDayEditor(day.key, day.label)}
                      style={{
                        borderRadius: radius.sm,
                        backgroundColor: slot.open ? colors.bg : 'transparent',
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                      }}
                    >
                      <Text
                        variant="bodySMedium"
                        color={slot.open ? colors.text : colors.textTertiary}
                      >
                        {slot.open ? `${slot.from} – ${slot.to}` : 'Nghỉ'}
                      </Text>
                    </Pressable>

                    <View style={{ flex: 1 }} />

                    <Toggle
                      value={slot.open}
                      onChange={(next) =>
                        setHours((prev) => ({
                          ...prev,
                          [day.key]: { ...slot, open: next },
                        }))
                      }
                    />
                  </Row>
                );
              })}
            </Card>

            <Pressable
              onPress={openSlotEditor}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                backgroundColor: colors.primary50,
                borderRadius: radius.lg,
                paddingHorizontal: 14,
                paddingVertical: 12,
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <ShoppingBag size={20} color={colors.primary700} strokeWidth={2} />
              <View style={{ flex: 1 }}>
                <Text variant="bodySMedium" color={colors.primary700}>
                  Khung nhận túi mặc định
                </Text>
                <Text variant="caption" color={colors.primary700}>
                  {defaultStart} – {defaultEnd} (trước giờ đóng cửa)
                </Text>
              </View>
              <Pencil size={19} color={colors.primary700} strokeWidth={2} />
            </Pressable>
          </>
        ) : null}
      </Screen>

      <Modal visible={!!editTarget} transparent animationType="fade" onRequestClose={() => setEditTarget(null)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: colors.overlay }}
        >
          <Card style={{ gap: 14 }}>
            <Row between>
              <Text variant="h3">
                {editTarget?.mode === 'slot'
                  ? 'Khung nhận túi mặc định'
                  : `Giờ mở cửa · ${editTarget?.label ?? ''}`}
              </Text>
              <Pressable onPress={() => setEditTarget(null)} hitSlop={8}>
                <X size={22} color={colors.text} />
              </Pressable>
            </Row>

            <Row gap={12}>
              <Input
                label="Từ"
                value={fromDraft}
                onChangeText={(value) => {
                  setFromDraft(value);
                  setDraftError(undefined);
                }}
                placeholder="07:00"
                maxLength={5}
                containerStyle={{ flex: 1 }}
              />
              <Input
                label="Đến"
                value={toDraft}
                onChangeText={(value) => {
                  setToDraft(value);
                  setDraftError(undefined);
                }}
                placeholder="21:00"
                maxLength={5}
                containerStyle={{ flex: 1 }}
              />
            </Row>

            {draftError ? (
              <Text variant="caption" color={colors.error}>
                {draftError}
              </Text>
            ) : null}

            <Button label="Cập nhật" onPress={applyTimeEdit} />
          </Card>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

