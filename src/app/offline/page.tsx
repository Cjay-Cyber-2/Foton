import Link from 'next/link';
import { ApertureMark } from '@/components/agents/Avatars';

export const metadata = { title: 'Offline · Foton' };

export default function Offline() {
  return (
    <main id="main" className="wrap" style={{ minHeight: '80vh', display: 'grid', placeItems: 'center', textAlign: 'center' }}>
      <div style={{ display: 'grid', gap: 16, justifyItems: 'center' }}>
        <ApertureMark size={88} phase="partial" />
        <h1 className="h2">You’re offline.</h1>
        <p className="muted" style={{ maxWidth: '44ch', margin: 0 }}>New investigations need live data. Reports you saved earlier are still on this device.</p>
        <Link className="btn btn-ghost" href="/reports">Open saved reports</Link>
      </div>
    </main>
  );
}
