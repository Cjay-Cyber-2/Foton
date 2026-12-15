import { Suspense } from 'react';
import { Nav } from '@/components/ui/Nav';
import { Footer } from '@/components/ui/Footer';
import { InvestigateClient } from './InvestigateClient';

export const metadata = { title: 'Investigate · Foton' };

export default function Page() {
  return (
    <>
      <Nav minimal />
      <main id="main" className="wrap ws-wrap">
        <Suspense fallback={null}>
          <InvestigateClient />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
