import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { Voucher } from '@/api/types';

export type PaymentMethod = 'momo' | 'zalopay' | 'visa' | 'qr' | 'cash';
export type SavedCard = { holder: string; last4: string; expiry: string };

type CheckoutState = {
  paymentMethod: PaymentMethod;
  setPaymentMethod: (method: PaymentMethod) => void;
  savedCard: SavedCard | null;
  saveCard: (card: SavedCard) => void;
  selectedVoucher: Voucher | null;
  setSelectedVoucher: (voucher: Voucher | null) => void;
  usedVouchers: Voucher[];
  markVoucherUsed: (voucher: Voucher) => void;
};

const CheckoutContext = createContext<CheckoutState | null>(null);

export function CheckoutProvider({ children }: { children: React.ReactNode }) {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [savedCard, setSavedCard] = useState<SavedCard | null>(null);
  const [selectedVoucher, setSelectedVoucher] = useState<Voucher | null>(null);
  const [usedVouchers, setUsedVouchers] = useState<Voucher[]>([]);

  const saveCard = useCallback((card: SavedCard) => setSavedCard(card), []);
  const markVoucherUsed = useCallback((voucher: Voucher) => {
    setUsedVouchers((current) => [voucher, ...current.filter((item) => item._id !== voucher._id)]);
    setSelectedVoucher((current) => current?._id === voucher._id ? null : current);
  }, []);

  const value = useMemo(
    () => ({
      paymentMethod,
      setPaymentMethod,
      savedCard,
      saveCard,
      selectedVoucher,
      setSelectedVoucher,
      usedVouchers,
      markVoucherUsed,
    }),
    [paymentMethod, savedCard, saveCard, selectedVoucher, usedVouchers, markVoucherUsed],
  );

  return <CheckoutContext.Provider value={value}>{children}</CheckoutContext.Provider>;
}

export function useCheckout() {
  const context = useContext(CheckoutContext);
  if (!context) throw new Error('useCheckout must be used inside CheckoutProvider');
  return context;
}
