import type { Voucher } from '@/api/types';

export function voucherDiscount(voucher: Voucher | null, subtotal: number, now = Date.now()) {
  if (!voucher) return 0;
  if (voucher.expiresAt) {
    const expiresAt = Date.parse(voucher.expiresAt);
    if (Number.isFinite(expiresAt) && expiresAt <= now) return 0;
  }
  if (subtotal < (voucher.minOrder ?? 0)) return 0;
  const discount = voucher.percent ? Math.round((subtotal * voucher.percent) / 100) : voucher.discount ?? 0;
  return Math.min(discount, subtotal);
}

export function voucherIsExpired(voucher: Voucher, now = Date.now()) {
  if (!voucher.expiresAt) return false;
  const expiresAt = Date.parse(voucher.expiresAt);
  return Number.isFinite(expiresAt) && expiresAt <= now;
}
