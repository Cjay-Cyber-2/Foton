'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Mark } from '@/components/agents/Avatars';
import { settingsDialog, useByokKey } from '@/lib/keystore';

const LINKS = [
  { href: '/methodology', label: 'Methodology' },
  { href: '/reports', label: 'Reports' },
];

/** `minimal` is kept for API compatibility with app pages; the bar is the same everywhere. */
export function Nav(_props: { minimal?: boolean } = {}) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const key = useByokKey();
  const path = usePathname();

  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 8);
    f();
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);

  useEffect(() => setOpen(false), [path]);

  const openSettings = () => { setOpen(false); settingsDialog.open(); };

  return (
    <header className={`nav ${scrolled ? 'scrolled' : ''} ${open ? 'open' : ''}`}>
      <div className="wrap nav-inner">
        <Link href="/" className="brand" aria-label="Foton home">
          <Mark size={30} />
          <span className="brand-word" aria-hidden="true">foton</span>
        </Link>
        <nav className="nav-links" aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} className="link hide-sm" href={l.href} aria-current={path === l.href ? 'page' : undefined}>{l.label}</Link>
          ))}
          <button type="button" className="link hide-sm" onClick={openSettings} aria-label={key ? 'Settings: your Gemini key is active' : 'Settings'}>
            {key && <span className="key-dot" aria-hidden="true" />}Settings
          </button>
          <Link className="btn btn-primary btn-sm nav-cta" href="/investigate">
            <span>Start<span className="hide-xs"> an investigation</span></span>
          </Link>
          <button type="button" className="btn btn-quiet btn-sm nav-menu-btn" aria-expanded={open} aria-controls="nav-sheet" onClick={() => setOpen((o) => !o)}>
            {open ? 'Close' : 'Menu'}
          </button>
        </nav>
      </div>
      <div id="nav-sheet" className="nav-sheet" data-open={open ? '' : undefined} hidden={!open}>
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} onClick={() => setOpen(false)} aria-current={path === l.href ? 'page' : undefined}>{l.label}</Link>
        ))}
        <Link href="/#investigators" onClick={() => setOpen(false)}>Meet the investigators</Link>
        <button type="button" onClick={openSettings}>{key ? 'Settings · your key is active' : 'Settings'}</button>
      </div>
    </header>
  );
}
