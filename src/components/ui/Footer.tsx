import Link from 'next/link';
import { Mark } from '@/components/agents/Avatars';

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-grid">
          <div className="footer-col">
            <Link href="/" className="brand" aria-label="Foton home"><Mark size={26} /><span className="brand-word" aria-hidden="true" style={{ fontSize: 20 }}>foton</span></Link>
            <p style={{ margin: '6px 0 0', maxWidth: '32ch' }}>Two perspectives. Evidence at the center.</p>
          </div>
          <nav className="footer-col" aria-label="Footer">
            <p className="footer-h">Product</p>
            <Link href="/investigate">Start an investigation</Link>
            <Link href="/reports">Saved reports</Link>
            <Link href="/methodology">Methodology &amp; limits</Link>
            <a href="https://github.com/Cjay-Cyber-2/Foton" rel="noopener noreferrer" target="_blank">Source on GitHub ↗</a>
          </nav>
          <div className="footer-col">
            <p className="footer-h">Data</p>
            <span>Market and pool data by <a href="https://www.coingecko.com" rel="noopener noreferrer" target="_blank">CoinGecko</a></span>
            <span>On-chain data from Solana JSON-RPC</span>
            <span>Bring your own key, or use the AI model already connected</span>
          </div>
          <div className="footer-col">
            <p className="footer-h">Honest limits</p>
            <span>Read-only research, not financial advice. A report is a snapshot, never a safety guarantee.</span>
          </div>
        </div>
        <div className="footer-base">
          <span>Built for the Long Tail hackathon, AI Agents track.</span>
          <span>Not affiliated with CoinGecko or Solana.</span>
        </div>
      </div>
    </footer>
  );
}
