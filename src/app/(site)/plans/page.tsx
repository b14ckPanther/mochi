import type { Metadata } from 'next';
import Plans from '@/components/plans/Plans';

export const metadata: Metadata = {
  title: 'Plans',
  description: 'Practice free, sign in for more of Mochi, or bring your own Claude key.',
  alternates: { canonical: '/plans' },
};

export default function PlansPage() {
  return <Plans />;
}
