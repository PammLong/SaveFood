import { Alert, Pressable } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Heart } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import { useAuth } from '@/context/auth';
import { colors } from '@/theme';

export function FavoriteStoreButton({ storeId }: { storeId: string }) {
  const { user, setUser } = useAuth();
  const queryClient = useQueryClient();
  const favorite = user?.favorites?.includes(storeId) ?? false;
  const mutation = useMutation({
    mutationFn: async () => (await api.post<{ favorite: boolean; favorites: string[] }>(`/users/me/favorites/${storeId}`)).data,
    onSuccess: (data) => {
      if (user) setUser({ ...user, favorites: data.favorites });
      queryClient.invalidateQueries({ queryKey: ['buyer-favorites'] });
    },
    onError: (error) => Alert.alert('Không thể cập nhật yêu thích', errorMessage(error)),
  });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={favorite ? 'Bỏ yêu thích cửa hàng' : 'Yêu thích cửa hàng'}
      disabled={mutation.isPending}
      onPress={() => mutation.mutate()}
      hitSlop={8}
      style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}
    >
      <Heart size={20} color={favorite ? colors.error : colors.textSecondary} fill={favorite ? colors.error : 'transparent'} />
    </Pressable>
  );
}
