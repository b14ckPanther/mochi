import type { Metadata } from 'next';
import { enabledProviders } from '@/lib/auth';
import Plans from '@/components/plans/Plans';

export const metadata: Metadata = {
  title: 'Plans · Mochi',
  description: 'Practice free, sign in for more of Mochi, or bring your own Claude key.',
};

export default function PlansPage() {
  return <Plans providers={enabledProviders} />;
}
