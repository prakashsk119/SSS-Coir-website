import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'CMS Admin | SSS Coir',
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-ivory text-forest">{children}</div>
  );
}
