import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'foodsave.search-history';
const MAX_RECENT_SEARCHES = 6;

export async function loadRecentSearches(): Promise<string[]> {
  const stored = await AsyncStorage.getItem(KEY);
  if (!stored) return [];
  const parsed: unknown = JSON.parse(stored);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((value): value is string => typeof value === 'string').slice(0, MAX_RECENT_SEARCHES);
}

export async function rememberSearch(term: string): Promise<string[]> {
  const normalized = term.trim();
  if (!normalized) return loadRecentSearches();
  const recent = await loadRecentSearches();
  const next = [normalized, ...recent.filter((item) => item.toLocaleLowerCase('vi') !== normalized.toLocaleLowerCase('vi'))]
    .slice(0, MAX_RECENT_SEARCHES);
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export async function removeRecentSearch(term: string): Promise<string[]> {
  const next = (await loadRecentSearches()).filter((item) => item !== term);
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export async function clearRecentSearches(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}
