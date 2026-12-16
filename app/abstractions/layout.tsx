import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Abstractions snapshot',
  description: 'The Abstractions holder snapshot was taken on Dec 16, 2026 and is final. Paste a wallet address to see the pieces it held.',
  alternates: { canonical: 'https://tut-house.com/abstractions' },
};

export default function AbstractionsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
