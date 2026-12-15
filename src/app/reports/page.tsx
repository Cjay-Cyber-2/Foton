import { Suspense } from 'react';
import { Nav } from '@/components/ui/Nav';
import { Footer } from '@/components/ui/Footer';
import { ReportsClient } from './ReportsClient';

export const metadata = { title: 'Saved reports · Foton' };

export default function Page() {
  return (
    <>
      <Nav minimal />
      <main id="main" className="wrap ws-wrap">
        <Suspense fallback={null}><ReportsClient /></Suspense>
      </main>
      <Footer />
    </>
  );
}
