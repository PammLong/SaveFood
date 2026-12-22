import type { ImpactBadge, ImpactSummary } from '@/api/types';

export type CatalogBadge = ImpactBadge & { localOnly?: boolean };

export const EXTRA_BADGES: CatalogBadge[] = [
  { id: 'local-kg50', title: 'Người giải cứu 50 kg', desc: 'Cứu 50 kg thực phẩm', icon: 'leaf', metric: 'kg', goal: 50, progress: 0, unlocked: false, localOnly: true },
  { id: 'local-kg100', title: 'Người giải cứu 100 kg', desc: 'Cứu 100 kg thực phẩm', icon: 'trophy', metric: 'kg', goal: 100, progress: 0, unlocked: false, localOnly: true },
  { id: 'local-bags50', title: 'Giải cứu 50 túi', desc: 'Giải cứu 50 túi bất ngờ', icon: 'bag', metric: 'bags', goal: 50, progress: 0, unlocked: false, localOnly: true },
  { id: 'local-bags100', title: 'Giải cứu 100 túi', desc: 'Giải cứu 100 túi bất ngờ', icon: 'bag', metric: 'bags', goal: 100, progress: 0, unlocked: false, localOnly: true },
  { id: 'local-co2-100', title: 'Giảm 100 kg CO₂', desc: 'Giảm 100 kg khí thải CO₂', icon: 'co2', metric: 'co2', goal: 100, progress: 0, unlocked: false, localOnly: true },
  { id: 'local-donor5', title: 'Trái tim sẻ chia', desc: 'Quyên góp 5 suất ăn', icon: 'hand-heart', metric: 'donations', goal: 5, progress: 0, unlocked: false, localOnly: true },
  { id: 'local-review10', title: 'Người góp ý tích cực', desc: 'Viết 10 đánh giá', icon: 'star', metric: 'reviews', goal: 10, progress: 0, unlocked: false, localOnly: true },
  { id: 'local-streak30', title: 'Chuỗi 30 ngày', desc: 'Giải cứu thực phẩm 30 ngày liên tiếp', icon: 'flame', metric: 'streak', goal: 30, progress: 0, unlocked: false, localOnly: true },
  { id: 'local-friends5', title: 'Đại sứ FoodSave', desc: 'Mời 5 bạn bè tham gia', icon: 'users', metric: 'referrals', goal: 5, progress: 0, unlocked: false, localOnly: true },
  { id: 'local-stores10', title: 'Khách quen', desc: 'Khám phá 10 cửa hàng', icon: 'store', metric: 'stores', goal: 10, progress: 0, unlocked: false, localOnly: true },
  { id: 'local-gifts5', title: 'Người đổi quà', desc: 'Đổi điểm lấy 5 phần quà', icon: 'gift', metric: 'redemptions', goal: 5, progress: 0, unlocked: false, localOnly: true },
  { id: 'local-green100', title: 'Ngôi sao xanh', desc: 'Tích lũy 10.000 điểm FoodSave', icon: 'star', metric: 'points', goal: 10000, progress: 0, unlocked: false, localOnly: true },
];

export function currentBadgeMetric(badge: ImpactBadge, summary?: ImpactSummary) {
  if (!summary) return badge.progress;
  if (badge.metric === 'bags') return summary.impact.bagsSaved;
  if (badge.metric === 'kg') return summary.impact.kgSaved;
  if (badge.metric === 'co2') return summary.impact.co2;
  if (badge.metric === 'streak') return summary.streak;
  if (badge.metric === 'points') return summary.points;
  return badge.progress;
}

export function nextBadgeGoal(badge: ImpactBadge) {
  const nextGoals: Record<string, number> = {
    first: 10,
    bags10: 50,
    kg25: 50,
    co2: 100,
    donor: 5,
    review: 10,
    streak: 30,
    friends: 5,
  };
  return nextGoals[badge.id] ?? Math.max(badge.goal * 2, badge.goal + 1);
}

export function rewardCategory(title: string, partner?: string) {
  const value = `${title} ${partner ?? ''}`.toLocaleLowerCase('vi');
  if (value.includes('voucher')) return 'Voucher';
  if (value.includes('suất ăn') || value.includes('cây xanh')) return 'Quà tặng xanh';
  return 'Quà tặng';
}
