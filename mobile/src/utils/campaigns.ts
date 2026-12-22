import type { Campaign } from '@/api/types';

export type CampaignCategory = 'Người già' | 'Trẻ em' | 'Bệnh viện' | 'Cộng đồng';

export function campaignCategory(campaign: Campaign): CampaignCategory {
  const text = `${campaign.title} ${campaign.organization ?? ''} ${campaign.description ?? ''} ${campaign.location ?? ''}`.toLocaleLowerCase('vi');
  if (/người cao tuổi|người già|cụ ông|cụ bà|viện dưỡng lão/.test(text)) return 'Người già';
  if (/trẻ em|trẻ nhỏ|em nhỏ|mái ấm|học sinh/.test(text)) return 'Trẻ em';
  if (/bệnh viện|bệnh nhân|y tế/.test(text)) return 'Bệnh viện';
  return 'Cộng đồng';
}

export function campaignDaysRemaining(endsAt?: string) {
  if (!endsAt) return null;
  const end = new Date(endsAt);
  if (Number.isNaN(end.getTime())) return null;
  return Math.max(0, Math.ceil((end.getTime() - Date.now()) / 86400000));
}

export function campaignProgress(raised: number, goal: number) {
  if (goal <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((raised / goal) * 100)));
}
