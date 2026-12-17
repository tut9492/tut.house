import tutTeeRedeemers from './tut-tee-redeemers.json';
import { getLinkedWallets, getPrimaryForLinked } from './db';

// The Tut Tee (tut RWA F_001): ERC-1155 token 14935 inside DYLI's shared merch contract on Abstract.
// Unlike the Abstractions snapshot this is read LIVE: shirts are still held, traded and redeemed, and a
// holder who links a wallet in the Collectors Hub is mapped from then on.
const TEE_CONTRACT = '0x458422e93bf89a109afc4fac00aacf2f18fcf541';
const TEE_TOKEN_ID = 14935;
const REDEEMED = new Map(
  Object.entries(tutTeeRedeemers as Record<string, number>).map(([w, n]) => [w.toLowerCase(), Number(n) || 0]),
);

export type TutTeeStatus = 'same' | 'linked-primary' | 'linked-abstract' | 'unlinked';
export type TutTee = {
  held: number;          // shirts held on chain right now, across this wallet and wallets linked to it
  heldLinked: number;    // of those, how many sit in linked wallets
  redeemed: number;      // physical shirts already redeemed (credited from DYLI's redemption list)
  status: TutTeeStatus;
  mappedTo: string;      // the wallet these shirts are mapped to ('' when not mapped yet)
};

function rpcUrl(): string {
  return process.env.ALCHEMY_API_KEY
    ? `https://abstract-mainnet.g.alchemy.com/v2/${process.env.ALCHEMY_API_KEY}`
    : 'https://api.mainnet.abs.xyz';
}

const pad = (hex: string) => hex.replace(/^0x/, '').toLowerCase().padStart(64, '0');

export async function getTutTee(address: string): Promise<TutTee> {
  const wallet = address.toLowerCase();
  const [primary, linked] = await Promise.all([getPrimaryForLinked(wallet), getLinkedWallets(wallet)]);
  const wallets = [wallet, ...linked.filter((l) => l !== wallet)];

  // One batched call: balanceOf(wallet, 14935) for each wallet, plus whether the pasted wallet is a contract.
  const calls: unknown[] = wallets.map((w, i) => ({
    jsonrpc: '2.0',
    id: i,
    method: 'eth_call',
    params: [{ to: TEE_CONTRACT, data: `0x00fdd58e${pad(w)}${pad(TEE_TOKEN_ID.toString(16))}` }, 'latest'],
  }));
  calls.push({ jsonrpc: '2.0', id: wallets.length, method: 'eth_getCode', params: [wallet, 'latest'] });

  const res = await fetch(rpcUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    body: JSON.stringify(calls),
  });
  if (!res.ok) throw new Error(`tee rpc ${res.status}`);
  const out = (await res.json()) as { id: number; result?: string; error?: unknown }[];
  if (!Array.isArray(out)) throw new Error('tee rpc: unexpected reply');
  const byId = new Map(out.map((o) => [o.id, o]));

  const balances = wallets.map((_, i) => {
    const r = byId.get(i);
    if (!r || r.error || !r.result || r.result === '0x') throw new Error('tee rpc: balance missing');
    return Number(BigInt(r.result));
  });
  const code = byId.get(wallets.length);
  if (!code || code.error || typeof code.result !== 'string') throw new Error('tee rpc: code missing');
  const isContract = code.result !== '0x' && code.result !== '';

  const held = balances.reduce((a, b) => a + b, 0);
  const heldLinked = held - balances[0];

  let status: TutTeeStatus;
  let mappedTo: string;
  if (primary) { status = 'linked-abstract'; mappedTo = primary; }
  else if (isContract) { status = 'unlinked'; mappedTo = ''; }
  else if (heldLinked > 0) { status = 'linked-primary'; mappedTo = wallet; }
  else { status = 'same'; mappedTo = wallet; }

  return { held, heldLinked, redeemed: REDEEMED.get(wallet) || 0, status, mappedTo };
}
