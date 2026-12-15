import Link from 'next/link';
import { Mark } from '@/components/agents/Avatars';

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap" style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <div>
          <div className="brand" style={{ marginBottom: 10 }}><Mark size={22} /><span className="brand-word" style={{ fontSize: 18 }}>foton</span></div>
          <p style={{ margin: 0, maxWidth: 34 + 'ch' }}>Two perspectives. Evidence at the center. Read-only research, not financial advice.</p>
        </div>
        <div style={{ display: 'grid', gap: 8, alignContent: 'start' }}>
          <Link href="/investigate">Investigate a token</Link>
          <Link href="/methodology">Methodology &amp; limits</Link>
          <Link href="/reports">Saved reports</Link>
          <a href="https://github.com/Cjay-Cyber-2/Foton" rel="noopener noreferrer" target="_blank">Source on GitHub</a>
        </div>
        <div style={{ display: 'grid', gap: 8, alignContent: 'start' }}>
          <span>Market and pool data by <a href="https://www.coingecko.com" rel="noopener noreferrer" target="_blank">CoinGecko</a></span>
          <span>On-chain data from Solana JSON-RPC</span>
          <span>Reasoning by Google Gemini (free tier)</span>
          <span>Built for the Long Tail hackathon, AI Agents track. Not affiliated with CoinGecko, Solana or Google.</span>
        </div>
      </div>
    </footer>
  );
}
