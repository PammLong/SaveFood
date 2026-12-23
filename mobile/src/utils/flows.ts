import { router } from 'expo-router';
import type { Role } from '@/api/types';

export function isRole(value: unknown): value is Role {
  return value === 'buyer' || value === 'store' || value === 'volunteer';
}

export function roleFromParam(value: unknown): Role | undefined {
  const role = Array.isArray(value) ? value[0] : value;
  return isRole(role) ? role : undefined;
}

/** Where a newly registered account goes after OTP. */
export function afterSignup(role: Role) {
  if (role === 'store') router.replace('/store/onboard/register');
  else if (role === 'volunteer') router.replace('/volunteer/onboard');
  else router.replace({ pathname: '/(auth)/location', params: { next: 'interests' } });
}
