import type { Store } from '@/api/types';

export function isStoreOpenNow(store?: Pick<Store, 'openingHours'>) {
  const day = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date().getDay()];
  const hours = store?.openingHours?.[day];
  if (!hours?.open) return false;
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const [fromHour, fromMinute] = hours.from.split(':').map(Number);
  const [toHour, toMinute] = hours.to.split(':').map(Number);
  return currentMinutes >= fromHour * 60 + fromMinute && currentMinutes <= toHour * 60 + toMinute;
}
