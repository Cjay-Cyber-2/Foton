'use client';
import { useEffect, useRef, useState } from 'react';
import { keystore, settingsDialog, useByokKey, useSettingsOpen } from '@/lib/keystore';
import { motionPref, useMotionPref } from '@/lib/motion';

export function SettingsDialog() {
  const open = useSettingsOpen();
  const key = useByokKey();
  const ref = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState('');
  const [show, setShow] = useState(false);
  const [test, setTest] = useState<{ state: 'idle' | 'testing' | 'ok' | 'fail'; msg?: string }>({ state: 'idle' });
  const [consent, setConsent] = useState(false);
  const motion = useMotionPref();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  async function runTest() {
    setTest({ state: 'testing' });
    try {
      const r = await fetch('/api/key/test', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: draft }), cache: 'no-store' });
      const j = (await r.json()) as { ok: boolean; message?: string; model?: string };
      setTest(j.ok ? { state: 'ok', msg: `Works with ${j.model}.` } : { state: 'fail', msg: j.message ?? 'Key test failed.' });
    } catch {
      setTest({ state: 'fail', msg: 'Could not reach the server.' });
    }
  }

  return (
    <dialog ref={ref} className="settings" onClose={() => settingsDialog.close()} aria-labelledby="settings-title">
      <form method="dialog" className="settings-inner" onSubmit={(e) => e.preventDefault()}>
        <div className="settings-head">
          <div>
            <p className="eyebrow" style={{ margin: 0 }}>Settings</p>
            <h2 id="settings-title" className="settings-title">AI access and motion</h2>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => settingsDialog.close()} aria-label="Close settings">Close</button>
        </div>

        <div className="settings-sec">
        <p className="eyebrow" style={{ margin: 0 }}>AI access · shared key or your own</p>
        <div className="settings-mode">
          <div className={`mode ${!key ? 'on' : ''}`}>
            <span className="mode-state">{!key ? '● In use' : 'Available'}</span>
            <strong>Shared (default)</strong>
            <span className="meta">Runs on Foton’s free-tier Gemini key. No account needed. Limited runs per browser per day while shared quota lasts.</span>
          </div>
          <div className={`mode ${key ? 'on' : ''}`}>
            <span className="mode-state">{key ? '● In use' : 'Optional'}</span>
            <strong>Your Gemini key</strong>
            <span className="meta">Uses your Google project’s quota. Depending on your project’s billing settings, Google may charge you. Foton only calls free-tier models.</span>
          </div>
        </div>

        {key ? (
          <div className="key-set">
            <span className="chip chip-info"><span className="dot" />Your key is active for this tab · ••••{key.slice(-4)}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { keystore.set(null); setDraft(''); setTest({ state: 'idle' }); }}>Remove key</button>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            <label htmlFor="byok" className="meta">Gemini API key (get one free at Google AI Studio)</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input id="byok" className="textfield mono" type={show ? 'text' : 'password'} autoComplete="off" spellCheck={false} value={draft} onChange={(e) => { setDraft(e.target.value); setTest({ state: 'idle' }); }} placeholder="AIza…" maxLength={200} />
              <button type="button" className="btn btn-ghost btn-sm" style={{ height: 46 }} onClick={() => setShow((s) => !s)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
            </div>
            <label style={{ display: 'flex', gap: 10, alignItems: 'start', fontSize: 14, color: 'var(--muted)' }}>
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ marginTop: 4 }} />
              I understand this key uses my Google project’s quota and billing settings. Foton keeps it in this tab’s memory only and never stores or logs it.
            </label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <button type="button" className="btn btn-ghost btn-sm" disabled={draft.length < 30 || test.state === 'testing'} onClick={runTest}>{test.state === 'testing' ? 'Testing…' : 'Test connection'}</button>
              <button type="button" className="btn btn-primary btn-sm" disabled={draft.length < 30 || !consent} onClick={() => { keystore.set(draft); setDraft(''); settingsDialog.close(); }}>Use my key</button>
              {test.state === 'ok' && <span className="chip chip-live" role="status"><span className="dot" />{test.msg}</span>}
              {test.state === 'fail' && <span className="chip chip-danger" role="status">✕ {test.msg}</span>}
            </div>
            <p className="meta" style={{ margin: 0 }}>The key test sends one tiny request to Gemini. Your key travels only over HTTPS in the request body, never in a URL.</p>
          </div>
        )}
        <p className="meta" style={{ margin: 0 }}>A personal key still uses Foton’s shared CoinGecko and Solana access. Only public token data is sent to the model; Google’s free-tier terms allow it to be used to improve their products.</p>
        </div>

        <div className="settings-sec">
          <p className="eyebrow" style={{ margin: 0 }} id="motion-label">Motion</p>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            <p className="meta" style={{ margin: 0, maxWidth: '38ch' }}>Scroll scenes and investigator animations. “Reduced” keeps every state change but removes travel and loops. Your system setting is always respected.</p>
            <div className="seg" role="group" aria-labelledby="motion-label">
              <button type="button" aria-pressed={motion === 'system'} onClick={() => motionPref.set('system')}>Default</button>
              <button type="button" aria-pressed={motion === 'off'} onClick={() => motionPref.set('off')}>Reduced</button>
            </div>
          </div>
        </div>
      </form>
    </dialog>
  );
}
