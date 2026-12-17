'use client';

import { useState } from 'react';
import Link from 'next/link';
import { cdnImg } from '@/app/lib/img';

type Status = 'same' | 'linked-primary' | 'linked-abstract' | 'unlinked' | 'none';
type Result = {
  address: string;
  status: Status;
  destination: string;
  ownCount: number;
  linkedCount: number;
  tokens: { id: number; image: string }[];
  tee: { held: number; heldLinked: number; redeemed: number; status: 'same' | 'linked-primary' | 'linked-abstract' | 'unlinked'; mappedTo: string } | null;
};

function shortWallet(w: string) {
  return w ? `${w.slice(0, 6)}…${w.slice(-4)}` : '';
}

const PAGE_CSS = `
html { scrollbar-width:none; }
html::-webkit-scrollbar { display:none; }
#ab-page {
  --mono:ui-monospace,"SF Mono","Cascadia Code",Menlo,Consolas,monospace;
  --sans:"Segoe UI",-apple-system,BlinkMacSystemFont,Helvetica,Arial,sans-serif;
  --ink:#141019; --blue:#a9c6e8; --olive:#6f8600; --label:#8a8a93; --hair2:#e0e0e0;
  --shadow:4px 5px 0 0 rgba(20,16,30,.26), 0 16px 30px -12px rgba(30,20,45,.5);
  min-height:100vh; box-sizing:border-box; padding:34px 24px 70px; color:var(--ink);
  font-family:var(--sans); -webkit-font-smoothing:antialiased;
  background:#c3b8cb url(/assets/images/hubClouds.jpg) center/cover fixed no-repeat;
}
#ab-page::before { content:""; position:fixed; inset:0; background:url(/assets/images/hubPink.jpg) center/cover no-repeat; opacity:.6; mix-blend-mode:multiply; pointer-events:none; z-index:0; }
#ab-page .ab-top, #ab-page .win, #ab-page .foot { position:relative; z-index:1; }
#ab-page .ab-top { display:flex; align-items:center; justify-content:space-between; max-width:760px; margin:0 auto 22px; }
#ab-page .ab-wordmark { width:104px; height:46px; background-repeat:no-repeat; background-position:left center; background-size:contain; filter:brightness(0); }
#ab-page .ab-back { font:600 12.5px/1 var(--sans); color:#3a3a44; text-decoration:none; border:2.5px solid #000; border-radius:8px; background:#fff; padding:9px 14px; box-shadow:2px 2px 0 0 rgba(20,16,30,.22); }
#ab-page .ab-back:hover { background:#f4f4f2; }

#ab-page .win { max-width:760px; margin:0 auto; border:3px solid #000; border-radius:12px; background:#fff; box-shadow:var(--shadow); overflow:hidden; }
#ab-page .bar { display:flex; align-items:center; gap:10px; padding:11px 14px; border-bottom:3px solid #000; background:var(--blue); }
#ab-page .bar .t { font:700 15px/1 var(--mono); letter-spacing:.11em; color:#000; text-transform:uppercase; }
#ab-page .ctl { margin-left:auto; display:flex; gap:5px; }
#ab-page .ctl b { width:25px; height:21px; border:2.5px solid #000; border-radius:5px; background:#ededed; font:700 12px/1 var(--mono); display:grid; place-items:center; color:#000; }

#ab-page .lede { padding:18px 20px 0; font:400 13.5px/1.55 var(--sans); color:#4a4a52; }
#ab-page .lede b { color:var(--ink); font-weight:600; }
#ab-page .facts { display:flex; flex-wrap:wrap; gap:6px; padding:12px 20px 0; }
#ab-page .facts span { font:700 9px/1 var(--mono); letter-spacing:.08em; text-transform:uppercase; color:var(--label); border:1.5px solid var(--hair2); border-radius:5px; padding:5px 8px; }
#ab-page .facts span.final { color:var(--olive); border-color:#cfe0a0; background:#f4f8ec; }

#ab-page form { display:flex; gap:10px; padding:18px 20px 20px; border-bottom:2px solid #000; }
#ab-page input { flex:1; min-width:0; box-sizing:border-box; border:2.5px solid #000; border-radius:9px; background:#fff; color:#161616; font:600 16px/1.2 var(--mono); padding:11px 12px; }
#ab-page input::placeholder { color:#b3b3ba; font-weight:500; }
#ab-page input:focus { outline:3px solid var(--blue); outline-offset:1px; }
#ab-page button.go { font:600 13.5px/1 var(--sans); color:#fff; background:#1d2532; border:3px solid #000; border-radius:9px; padding:0 22px; box-shadow:3px 3px 0 0 rgba(20,16,30,.24); cursor:pointer; }
#ab-page button.go:hover { background:#171d28; }
#ab-page button.go:disabled { opacity:.6; cursor:default; }

#ab-page .res { padding:22px 20px 24px; }
#ab-page .idle { padding:30px 24px 36px; text-align:center; font:400 14px/1.6 var(--sans); color:#6a6a72; }
#ab-page .count { display:flex; align-items:baseline; gap:12px; flex-wrap:wrap; }
#ab-page .count .n { font:800 46px/1 var(--mono); font-variant-numeric:tabular-nums; color:#20202a; }
#ab-page .count .l { font:600 15px/1.2 var(--sans); color:#2a2a34; }
#ab-page .count .w { margin-left:auto; font:600 12px/1 var(--mono); color:var(--label); }
#ab-page .note { border:2.5px solid #000; border-radius:9px; padding:12px 14px; font:500 13.5px/1.5 var(--sans); color:#20202a; background:#f4f8ec; }
#ab-page .count + .note { margin-top:14px; }
#ab-page .note.warn { background:#fdf1dc; }
#ab-page .note.none { background:#f7f7f5; }
#ab-page .note code { font:600 12.5px/1 var(--mono); }
#ab-page .grid { margin-top:18px; display:grid; grid-template-columns:repeat(4,1fr); gap:14px; }
#ab-page .pc { border:2.5px solid #000; border-radius:9px; overflow:hidden; background:#f1f0ee; box-shadow:2px 3px 0 0 rgba(20,16,30,.2); }
#ab-page .pc .im { aspect-ratio:3/4; background:#e9e7e4; }
#ab-page .pc img { display:block; width:100%; height:100%; object-fit:cover; }
#ab-page .pc .cap { border-top:2.5px solid #000; background:#fff; padding:8px 9px; font:700 11px/1 var(--mono); letter-spacing:.04em; color:#20202a; }

#ab-page .tee { margin-top:22px; border:2.5px solid #000; border-radius:9px; overflow:hidden; background:#fff; box-shadow:2px 3px 0 0 rgba(20,16,30,.2); display:grid; grid-template-columns:150px 1fr; }
#ab-page .tee .ph { background:#f1f0ee; border-right:2.5px solid #000; }
#ab-page .tee .ph { display:flex; align-items:center; }
#ab-page .tee .ph img { display:block; width:100%; height:auto; aspect-ratio:1/1; object-fit:cover; }
#ab-page .tee .tx { padding:14px 16px; display:flex; flex-direction:column; gap:10px; justify-content:center; min-width:0; }
#ab-page .tee .k { font:700 9px/1 var(--mono); letter-spacing:.12em; text-transform:uppercase; color:var(--label); margin-bottom:5px; }
#ab-page .tee .nm { font:700 16px/1.2 var(--sans); color:#20202a; }
#ab-page .tee .nums { display:flex; gap:22px; flex-wrap:wrap; }
#ab-page .tee .nums div { display:flex; align-items:baseline; gap:7px; }
#ab-page .tee .nums b { font:800 30px/1 var(--mono); font-variant-numeric:tabular-nums; color:#20202a; }
#ab-page .tee .nums span { font:600 13px/1 var(--sans); color:#4a4a52; }
#ab-page .tee .st { font:500 13px/1.5 var(--sans); color:#20202a; }
#ab-page .tee .st.warn { background:#fdf1dc; border:2px solid #000; border-radius:7px; padding:8px 10px; }
#ab-page .tee .st code { font:600 12.5px/1 var(--mono); }
#ab-page .tee .st a { color:inherit; font-weight:600; }

#ab-page .foot { max-width:760px; margin:16px auto 0; text-align:center; font:400 12px/1.5 var(--sans); color:#5f5f68; }

@media (max-width:560px) {
  #ab-page { padding:22px 16px 50px; }
  #ab-page form { flex-direction:column; }
  #ab-page button.go { padding:13px 22px; }
  #ab-page .grid { grid-template-columns:repeat(2,1fr); gap:10px; }
  #ab-page .count .n { font-size:38px; }
  #ab-page .count .w { margin-left:0; width:100%; }
  #ab-page .tee { grid-template-columns:96px 1fr; }
  #ab-page .tee .nums { gap:14px; }
  #ab-page .tee .nums b { font-size:26px; }
}
@media (prefers-reduced-motion:reduce){ #ab-page * { transition-duration:.001ms !important; } }
`;

function statusLine(r: Result) {
  switch (r.status) {
    case 'unlinked':
      return { warn: true, text: <>This Abstract wallet was not linked before the snapshot. These pieces are in the unclaimed pile.</> };
    case 'linked-abstract':
      return { warn: false, text: <>This Abstract wallet was linked before the snapshot. Your new pieces will be sent to <code>{shortWallet(r.destination)}</code>.</> };
    case 'linked-primary':
      return r.ownCount
        ? { warn: false, text: <>{r.ownCount} held in this wallet and {r.linkedCount} in your linked Abstract wallet. Your new pieces will be sent to this address.</> }
        : { warn: false, text: <>Held in your linked Abstract wallet. Your new pieces will be sent to this address.</> };
    default:
      return { warn: false, text: <>Your new pieces will be sent to this same address.</> };
  }
}

function teeLine(t: NonNullable<Result['tee']>) {
  switch (t.status) {
    case 'unlinked':
      return { warn: true, text: <>This Abstract wallet is not linked yet. Link it in the <Link href="/">Collectors Hub</Link> to map your shirt to your Ethereum wallet.</> };
    case 'linked-abstract':
      return { warn: false, text: <>Mapped to your linked wallet <code>{shortWallet(t.mappedTo)}</code>.</> };
    case 'linked-primary':
      return { warn: false, text: <>{t.heldLinked} held in your linked wallet. Mapped to this address.</> };
    default:
      return { warn: false, text: <>Mapped to this address.</> };
  }
}

export default function AbstractionsPage() {
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result | null>(null);

  const check = async (e: React.FormEvent) => {
    e.preventDefault();
    const address = value.trim().toLowerCase();
    setResult(null);
    if (!/^0x[a-f0-9]{40}$/.test(address)) {
      setError('That is not a wallet address. It starts with 0x and is 42 characters long.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`/api/abstractions/snapshot?address=${address}`);
      if (!res.ok) throw new Error('lookup failed');
      setResult(await res.json());
    } catch {
      setError('Could not read the snapshot right now. Try again in a moment.');
    } finally {
      setLoading(false);
    }
  };

  const line = result && result.tokens.length ? statusLine(result) : null;
  const tee = result?.tee && result.tee.held + result.tee.redeemed > 0 ? result.tee : null;
  const teeStatus = tee && tee.held > 0 ? teeLine(tee) : null;
  const teeBlock = tee ? (
    <div className="tee">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="ph"><img alt="TUT RWA F-001 T-shirt" src="/assets/images/rwa-f-001.webp" /></div>
      <div className="tx">
        <div><div className="k">Tut Tee</div><div className="nm">TUT™ RWA F-001</div></div>
        <div className="nums">
          {tee.held > 0 && <div><b>{tee.held}</b><span>held now</span></div>}
          {tee.redeemed > 0 && <div><b>{tee.redeemed}</b><span>redeemed</span></div>}
        </div>
        {teeStatus
          ? <div className={`st${teeStatus.warn ? ' warn' : ''}`}>{teeStatus.text}</div>
          : <div className="st">Your redeemed shirt is on record for this wallet.</div>}
      </div>
    </div>
  ) : null;

  return (
    <main id="ab-page">
      <style>{PAGE_CSS}</style>

      <div className="ab-top">
        <div className="ab-wordmark" style={{ backgroundImage: 'url(/assets/images/tutLogo.png)' }} aria-label="tut" />
        <Link href="/" className="ab-back">← tut.house</Link>
      </div>

      <div className="win">
        <div className="bar"><span className="t">Abstractions snapshot</span><span className="ctl"><b>X</b><b>_</b></span></div>

        <div className="lede">
          The <b>Abstractions</b> snapshot has been taken and is final. Paste your wallet address to see the pieces you held, and your Tut Tee.
        </div>
        <div className="facts">
          <span>Taken Dec 16, 2026</span><span>999 pieces</span><span>545 holders</span><span className="final">Final</span>
        </div>

        <form onSubmit={check}>
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="0x…"
            aria-label="Wallet address"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
          <button className="go" type="submit" disabled={loading}>{loading ? 'Checking…' : 'Check'}</button>
        </form>

        {error ? (
          <div className="res"><div className="note warn">{error}</div></div>
        ) : !result ? (
          <div className="idle">{loading ? 'Reading the snapshot…' : 'Your pieces will show here.'}</div>
        ) : !result.tokens.length ? (
          <div className="res">
            <div className="note none">No Abstractions at the snapshot for <code>{shortWallet(result.address)}</code>.</div>
            {teeBlock}
          </div>
        ) : (
          <div className="res">
            <div className="count">
              <span className="n">{result.tokens.length}</span>
              <span className="l">{result.tokens.length === 1 ? 'Abstraction' : 'Abstractions'} at the snapshot</span>
              <span className="w">{shortWallet(result.address)}</span>
            </div>
            {line && <div className={`note${line.warn ? ' warn' : ''}`}>{line.text}</div>}
            <div className="grid">
              {result.tokens.map((t) => (
                <div className="pc" key={t.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <div className="im"><img loading="lazy" alt={`Abstractions #${t.id}`} src={cdnImg(t.image, 384)} /></div>
                  <div className="cap">#{t.id}</div>
                </div>
              ))}
            </div>
            {teeBlock}
          </div>
        )}
      </div>

      <div className="foot">Abstractions are read from the Abstract chain at block 90338663. The Tut Tee is read live. Nothing to sign and no wallet to connect.</div>
    </main>
  );
}
