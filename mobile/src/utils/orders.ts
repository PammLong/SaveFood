import type { Order } from '@/api/types';

export function orderQrValue(order: Order) {
  return `FOODSAVE:${order._id}:${order.pickupCode}`;
}

export function pickupCodeLabel(order: Order) {
  const suffix = order.code.replace(/\D/g, '').slice(-4) || order.code.slice(-4);
  const code = order.pickupCode.match(/.{1,3}/g)?.join(' ') ?? order.pickupCode;
  return `FS - ${suffix} - ${code}`;
}

export function pickupStartsAt(pickupSlot?: string, now = new Date()) {
  if (!pickupSlot) return undefined;
  const match = /(\d{1,2}):(\d{2})/.exec(pickupSlot);
  if (!match) return undefined;

  const target = new Date(now);
  if (/ngày mai/i.test(pickupSlot)) target.setDate(target.getDate() + 1);
  target.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return target;
}

export function distanceBetween(
  from?: { lat: number; lng: number },
  to?: { lat: number; lng: number },
) {
  if (!from || !to) return undefined;
  const radians = (value: number) => (value * Math.PI) / 180;
  const dLat = radians(to.lat - from.lat);
  const dLng = radians(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
