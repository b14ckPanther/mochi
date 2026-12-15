import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Practice',
  description: 'Ten lessons on the patterns coding assessments test, Python drills, a timed mock test and pattern cards, graded the way the real tests grade. Free.',
  alternates: { canonical: '/learn' },
};

export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return children;
}
