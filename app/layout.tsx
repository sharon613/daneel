import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Daneel',
  description: 'A quiet, intelligent presence.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
