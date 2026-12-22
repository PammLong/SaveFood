import { router, useLocalSearchParams } from 'expo-router';
import { EmptyResults } from '@/components/buyer/EmptyResults';
import { Screen, TopAppBar } from '@/components/ui';
import { useExplore } from '@/context/explore';

export default function BuyerEmptyResults() {
  const params = useLocalSearchParams<{ q?: string }>();
  const { filters, setFilters, resetFilters } = useExplore();
  const returnToResults = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/buyer/search');
  };
  return (
    <Screen
      header={<TopAppBar title="Kết quả tìm kiếm" onBack={returnToResults} />}
      contentStyle={{ paddingBottom: 24 }}
    >
      <EmptyResults
        query={typeof params.q === 'string' ? params.q : undefined}
        radiusKm={filters.radiusKm}
        onExpand={() => {
          setFilters({ ...filters, radiusKm: 5, category: undefined, maxPrice: undefined });
          returnToResults();
        }}
        onClear={() => {
          resetFilters();
          returnToResults();
        }}
      />
    </Screen>
  );
}
