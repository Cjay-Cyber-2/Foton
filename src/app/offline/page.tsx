import Link from 'next/link';
import { ApertureMark } from '@/components/agents/Avatars';

export const metadata = { title: 'Offline · Foton' };

export default function Offline() {
  return (
    <main id="main" className="wrap offline">
      <div className="offline-inner">
        <ApertureMark size={120} phase="partial" />
        <p className="eyebrow" style={{ margin: '40px 0 0' }}>No connection</p>
        <h1 className="display offline-title">You’re offline.</h1>
        <p className="lede" style={{ margin: '24px auto 0', maxWidth: '40ch' }}>New investigations need live data. Reports you saved earlier are still on this device.</p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center', marginTop: 40 }}>
          <Link className="btn btn-primary" href="/reports">Open saved reports</Link>
          <Link className="btn btn-ghost" href="/">Home</Link>
        </div>
      </div>
    </main>
  );
}
