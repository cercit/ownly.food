import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { cancelGroup, lockGroup, placeGroup } from '../api/ownly-api.ts';
import { rupees, splitRuleName } from '../lib/format.ts';
import { hrefFor, navigate } from '../lib/router.ts';
import { Badge, Button, Card, Empty, ErrorNote, Modal, Spinner } from '../ui/kit.tsx';
import { ChargesLines } from '../components/ShareBreakdown.tsx';
import { useGroup } from '../ui/group.tsx';

export function CheckoutScreen({ gid }: { gid: string }) {
  const { member: g, preview, error, loading, refresh } = useGroup(gid);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<'place' | 'cancel' | null>(null);

  if (loading && !g) return <Spinner />;
  if (error && !g) return <ErrorNote message={error} onRetry={refresh} />;
  if (preview || !g) return <Empty title="Join this group first" />;
  if (!g.is_host) return <Empty title="Only the host can check out" hint="The host locks and places the order." action={<a href={hrefFor({ name: 'cart', gid })} className="btn">Back to the cart</a>} />;
  if (g.status === 'placed' || g.status === 'delivered') return <Empty title="This order is already placed" action={<a href={hrefFor({ name: 'confirmed', gid })} className="btn">See the confirmation</a>} />;
  if (g.status === 'cancelled') return <Empty title="This order was cancelled" />;

  const sharedItems = g.members.flatMap(m => m.items.filter(i => i.is_shared));
  const notDone = g.members.filter(m => !m.done && !m.is_me);
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); setErr(null); try { await fn(); } catch (e) { setErr((e as Error).message); setConfirm(null); } finally { setBusy(false); } };

  return (
    <div className="max-w-3xl mx-auto space-y-7 sm:space-y-9">
      <a href={hrefFor({ name: 'cart', gid })} className="group inline-flex items-center gap-3 text-sm font-semibold text-body no-underline hover:text-brand-ink"><span className="disc"><ArrowLeft className="size-5" aria-hidden /></span>Back to the cart</a>
      <h1 className="text-3xl sm:text-4xl">Host checkout</h1>
      <Card>
        <div className="flex flex-wrap items-center gap-4 mb-3"><h2 className="text-2xl">{g.restaurant.name}</h2><Badge tone={g.status === 'locked' ? 'pending' : 'paid'}>{g.status === 'locked' ? 'Locked' : 'Open'}</Badge></div>
        <p className="text-body">Split rule: <strong>{splitRuleName(g.split_rule)}</strong></p>
        <ul className="mt-6 space-y-5">
          {g.members.map(m => (
            <li key={m.member_id} className="well px-5 sm:px-6 py-5">
              <p className="font-bold flex flex-wrap items-center gap-3">{m.name}{m.is_me && ' (you)'}{m.done ? <Badge tone="paid" ticked>✓ Done</Badge> : <Badge tone="pending">Adding items</Badge>}</p>
              {m.items.length === 0 ? <p className="text-sm text-body mt-2">No dishes yet</p> :
                <ul className="text-body mt-3 space-y-1.5">{m.items.map(i => <li key={i.id} className="flex justify-between gap-3"><span>{i.qty} × {i.dish}{i.is_shared ? ' (shared)' : ''}{i.notes ? ` · ${i.notes}` : ''}</span><span className="tabular-nums">{rupees(i.qty * i.unit_price)}</span></li>)}</ul>}
            </li>))}
        </ul>
        {g.split_rule === 'itemised' && sharedItems.length > 0 && <p className="text-xs text-quiet mt-5">{sharedItems.length} shared {sharedItems.length === 1 ? 'dish is' : 'dishes are'} split equally across everyone.</p>}
        <div className="groove flex justify-between mt-6 pt-5 font-bold text-xl tracking-tight"><span>Food total</span><span className="tabular-nums" data-testid="food-total">{rupees(g.food_total)}</span></div>
      </Card>

      <Card>
        <h2 className="text-2xl">Charges for this order</h2>
        <p className="text-body mt-3 mb-6">Worked out automatically: delivery by distance, packaging per dish and GST on the food. Each is split equally across everyone, including you.</p>
        <ChargesLines group={g} />
        <div className="flex justify-between mt-6 px-5 sm:px-6 font-bold text-xl tracking-tight"><span>Whole bill</span><span className="tabular-nums" data-testid="bill-total">{rupees(g.food_total + g.charges.total)}</span></div>
        <p className="text-sm text-body mt-5">When you place the order, the database works out each person's share. You see all of them on the next screen.</p>
        {err && <div className="mt-6"><ErrorNote message={err} /></div>}
        <div className="mt-8 flex flex-wrap gap-4">
          {g.status === 'open' && <Button variant="secondary" busy={busy} onClick={() => run(async () => { await lockGroup(gid); await refresh(); })}>Lock the cart</Button>}
          <Button disabled={g.food_total <= 0} onClick={() => setConfirm('place')}>Place order</Button>
          <Button variant="danger" onClick={() => setConfirm('cancel')}>Cancel the order</Button>
        </div>
        {g.food_total <= 0 && <p className="text-sm text-body mt-5">The cart is empty. Add at least one dish to place the order.</p>}
      </Card>

      {confirm === 'place' && <Modal title="Place this order?" onClose={() => setConfirm(null)}>
        <p className="text-body">Food {rupees(g.food_total)} plus charges {rupees(g.charges.total)} = {rupees(g.food_total + g.charges.total)}. After this nobody can add dishes.</p>
        {notDone.length > 0 && <p className="note mt-6">{notDone.map(m => m.name).join(', ')} {notDone.length === 1 ? 'has' : 'have'} not tapped Done yet.</p>}
        <div className="mt-8 flex flex-wrap gap-4"><Button busy={busy} onClick={() => run(async () => { await placeGroup(gid); navigate({ name: 'confirmed', gid }); })}>Place order</Button><Button variant="secondary" onClick={() => setConfirm(null)}>Not yet</Button></div>
      </Modal>}
      {confirm === 'cancel' && <Modal title="Cancel this order?" onClose={() => setConfirm(null)}>
        <p className="text-body">Nobody can add dishes or pay after you cancel.</p>
        <div className="mt-8 flex flex-wrap gap-4"><Button variant="danger" busy={busy} onClick={() => run(async () => { await cancelGroup(gid); navigate({ name: 'orders' }); })}>Yes, cancel the order</Button><Button variant="secondary" onClick={() => setConfirm(null)}>Keep it</Button></div>
      </Modal>}
    </div>
  );
}
