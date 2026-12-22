import { Stack } from 'expo-router';
import { CheckoutProvider } from '@/context/checkout';
import { ExploreProvider } from '@/context/explore';
import { colors } from '@/theme';

export default function Layout() {
  return (
    <ExploreProvider>
      <CheckoutProvider>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
          <Stack.Screen
            name="voucher-select"
            options={{
              presentation: 'transparentModal',
              animation: 'slide_from_bottom',
              contentStyle: { backgroundColor: 'transparent' },
            }}
          />
          <Stack.Screen
            name="filters"
            options={{
              presentation: 'transparentModal',
              animation: 'slide_from_bottom',
              contentStyle: { backgroundColor: 'transparent' },
            }}
          />
        </Stack>
      </CheckoutProvider>
    </ExploreProvider>
  );
}
