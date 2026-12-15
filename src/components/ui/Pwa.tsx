'use client';
import { useEffect, useState } from 'react';

export function PwaRuntime() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    }
    const upd = () => setOffline(!navigator.onLine);
    upd();
    window.addEventListener('online', upd);
    window.addEventListener('offline', upd);
    return () => { window.removeEventListener('online', upd); window.removeEventListener('offline', upd); };
  }, []);
  return offline ? <div className="offline-banner" role="status">You’re offline. Saved reports still open; live investigations need a connection.</div> : null;
}

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function InstallButton() {
  const [evt, setEvt] = useState<BIP | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const h = (e: Event) => { e.preventDefault(); setEvt(e as BIP); };
    window.addEventListener('beforeinstallprompt', h);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) && !(window.navigator as { standalone?: boolean }).standalone);
    setInstalled(window.matchMedia('(display-mode: standalone)').matches);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);
  if (installed) return <span className="meta">Installed</span>;
  if (evt) return <button className="btn btn-ghost btn-sm" onClick={async () => { await evt.prompt(); setEvt(null); }}>Install app</button>;
  if (ios) return <span className="meta">To install: Share → Add to Home Screen</span>;
  return <span className="meta">Installable from your browser menu on supported browsers</span>;
}
