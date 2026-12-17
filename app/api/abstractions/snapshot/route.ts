import { NextRequest, NextResponse } from 'next/server';
import snapshot from '@/app/lib/abstractions-snapshot.json';
import { getTutTee, type TutTee } from '@/app/lib/tutTee';

// Lookup against the FINAL Abstractions holder snapshot (Abstract block 90338663, 2026-12-16).
// Static data baked into the build: no chain call, no database, no sign-in. The snapshot never changes,
// so wallets linked on the Collectors Hub after it are deliberately not consulted for Abstractions.
// The Tut Tee part of the answer is different: it is read live (chain balance + current Hub links).
//
// holders[i] = [address, 'r' regular | 'a' Abstract wallet | 'c' contract, destination ('' = none)]
// tokens[id] = [holder index, image url]
type HolderRow = [string, string, string];
type TokenRow = [number, string];
const HOLDERS = snapshot.holders as HolderRow[];
const TOKENS = snapshot.tokens as unknown as Record<string, TokenRow>;

export type AbstractionsStatus = 'same' | 'linked-primary' | 'linked-abstract' | 'unlinked' | 'none';

export async function GET(request: NextRequest) {
  const address = (request.nextUrl.searchParams.get('address') || '').trim().toLowerCase();
  if (!/^0x[a-f0-9]{40}$/.test(address)) {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }

  const own: number[] = [];   // held by the pasted address itself
  const via: number[] = [];   // held by an Abstract wallet that was linked to the pasted address
  let me: HolderRow | null = null;
  for (const id of Object.keys(TOKENS)) {
    const holder = HOLDERS[TOKENS[id][0]];
    if (holder[0] === address) { own.push(Number(id)); me = holder; }
    else if (holder[1] === 'a' && holder[2] === address) via.push(Number(id));
  }

  let status: AbstractionsStatus = 'none';
  let destination = '';
  if (me && me[1] === 'a') {
    status = me[2] ? 'linked-abstract' : 'unlinked';
    destination = me[2];
  } else if (via.length) {
    status = 'linked-primary';
    destination = address;
  } else if (own.length) {
    // A regular wallet receives at itself. The one contract holder has no destination.
    status = me && me[1] === 'r' ? 'same' : 'unlinked';
    destination = me && me[1] === 'r' ? address : '';
  }

  // Tut Tee: live. A failure here must not take the Abstractions answer down with it.
  let tee: TutTee | null = null;
  try {
    tee = await getTutTee(address);
  } catch {
    tee = null;
  }

  const ids = [...own, ...via].sort((a, b) => a - b);
  return NextResponse.json(
    {
      address,
      status,
      destination,
      ownCount: own.length,
      linkedCount: via.length,
      tokens: ids.map((id) => ({ id, image: TOKENS[String(id)][1] })),
      tee,
    },
    { headers: { 'Cache-Control': 'public, max-age=30, s-maxage=60' } },
  );
}
