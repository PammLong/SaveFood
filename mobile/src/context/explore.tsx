import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ExploreFilters = {
  radiusKm: number;
  category?: string;
  pickupWindow: string;
  maxPrice?: number;
  availableOnly: boolean;
  openNow: boolean;
};

type ExploreState = {
  filters: ExploreFilters;
  setFilters: (filters: ExploreFilters) => void;
  resetFilters: () => void;
  favoriteBagIds: string[];
  toggleFavoriteBag: (id: string) => void;
  bagAlertsEnabled: boolean;
  setBagAlertsEnabled: (enabled: boolean) => void;
};

const DEFAULT_FILTERS: ExploreFilters = {
  radiusKm: 3,
  pickupWindow: 'any',
  availableOnly: true,
  openNow: false,
};
const BAG_FAVORITES_KEY = 'foodsave.favorite-bags';
const BAG_ALERTS_KEY = 'foodsave.favorite-bag-alerts';
const ExploreContext = createContext<ExploreState | null>(null);

export function ExploreProvider({ children }: { children: React.ReactNode }) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [favoriteBagIds, setFavoriteBagIds] = useState<string[]>([]);
  const [bagAlertsEnabled, setBagAlertsEnabled] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([AsyncStorage.getItem(BAG_FAVORITES_KEY), AsyncStorage.getItem(BAG_ALERTS_KEY)])
      .then(([favorites, alerts]) => {
        if (!active) return;
        if (favorites) {
          const parsed: unknown = JSON.parse(favorites);
          if (Array.isArray(parsed)) setFavoriteBagIds(parsed.filter((id): id is string => typeof id === 'string'));
        }
        setBagAlertsEnabled(alerts === 'true');
      })
      .catch((error: unknown) => console.error('Không thể tải dữ liệu khám phá đã lưu', error))
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(BAG_FAVORITES_KEY, JSON.stringify(favoriteBagIds))
      .catch((error: unknown) => console.error('Không thể lưu túi yêu thích', error));
  }, [favoriteBagIds, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(BAG_ALERTS_KEY, String(bagAlertsEnabled))
      .catch((error: unknown) => console.error('Không thể lưu cài đặt thông báo túi mới', error));
  }, [bagAlertsEnabled, hydrated]);

  const value = useMemo<ExploreState>(() => ({
    filters,
    setFilters,
    resetFilters: () => setFilters(DEFAULT_FILTERS),
    favoriteBagIds,
    toggleFavoriteBag: (id) => setFavoriteBagIds((current) => (
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    )),
    bagAlertsEnabled,
    setBagAlertsEnabled,
  }), [filters, favoriteBagIds, bagAlertsEnabled]);

  return <ExploreContext.Provider value={value}>{children}</ExploreContext.Provider>;
}

export function useExplore() {
  const context = useContext(ExploreContext);
  if (!context) throw new Error('useExplore must be used inside ExploreProvider');
  return context;
}
