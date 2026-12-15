'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Mark } from '@/components/agents/Avatars';
import { settingsDialog, useByokKey } from '@/lib/keystore';

export function Nav({ minimal = false }: { minimal?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const key = useByokKey();
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 8);
    f();
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);
  return (
    <header className={`nav ${scrolled ? 'scrolled' : ''}`}>
      <div className="wrap nav-inner">
        <Link href="/" className="brand" aria-label="Foton home">
          <Mark size={30} />
          <span className="brand-word">foton</span>
        </Link>
        <nav className="nav-links" aria-label="Main">
          {!minimal && <Link className="link hide-sm" href="/#investigators">Meet the investigators</Link>}
          <Link className="link hide-sm" href="/methodology">Methodology</Link>
          <Link className="link hide-sm" href="/reports">Saved</Link>
          <button className="btn btn-quiet btn-sm" onClick={() => settingsDialog.open()} aria-label="AI key settings">
            {key ? <span className="chip chip-info" style={{ height: 22 }}><span className="dot" />Your key</span> : 'Key'}
          </button>
          <Link className="btn btn-primary btn-sm" href="/investigate">Investigate</Link>
        </nav>
      </div>
    </header>
  );
}
