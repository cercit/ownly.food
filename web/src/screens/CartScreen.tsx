import { useMemo, useState } from 'react';
import { ChevronDown, Minus, Plus, Trash2 } from 'lucide-react';
import { addItem, cancelGroup, getMenu, leaveGroup, lockGroup, removeItem, setDone } from '../api/ownly-api.ts';
import { ChargesLines } from '../components/ShareBreakdown.tsx';
import { GroupLinks } from '../components/GroupLinks.tsx';
import { MAX_MEMBERS } from '../lib/config.ts';
import { labelName, mmss, rupees, splitRuleName } from '../lib/format.ts';
import { hrefFor, navigate } from '../lib/router.ts';
import type { Group, MenuItem } from '../lib/types.ts';
import { Avatar, Badge, Button, Card, Empty, ErrorNote, Field, Modal, Spinner, VegDot, inputCls, useLoad, useNow, useToast } from '../ui/kit.tsx';
import { SharePanel, useGroup } from '../ui/group.tsx';
import { imgSrc, imgSrcSet } from '../lib/img.ts';

export function CartScreen({ gid }: { gid: string }) {
  const { group, member, preview, error, loading, refresh } = useGroup(gid);
  const toast = useToast();
  const [tab, setTab] = useState<'menu' | 'cart'>('menu');
  const [picked, setPicked] = useState<MenuItem | null>(null);
  const [confirm, setConfirm] = useState<'cancel' | 'leave' | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const now = useNow();

  if (loading && !group) return <Spinner label="Loading the cart" />;
  if (error && !group) return <ErrorNote message={error} onRetry={refresh} />;
  if (preview) return <Empty title="Join this group first" hint="You are not in this group order yet." action={<a href={hrefFor({ name: 'join', code: preview.share_code })} className="btn">Go to join</a>} />;
  if (!member) return <Empty title="Group order not found" />;
  const g: Group = member;
  const open = g.status === 'open';
  const left = new Date(g.cut_off_at).getTime() - now;
  const mine = g.members.find(m => m.is_me);

  const act = async (fn: () => Promise<unknown>, done?: string) => {
    setBusy(true); setActionError(null);
    try { await fn(); if (done) toast.show(done); await refresh(); } catch (e) { setActionError((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <div>
      <Card className="mb-7 sm:mb-8">
        <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-6">
          <div className="min-w-0">
            <div className="flex flex-wrap gap-3 mb-5">
              <Badge tone="pink">Room {g.share_code}</Badge>
              <Badge tone={open ? 'paid' : 'pending'}>{({ open: 'Open', locked: 'Locked', placed: 'Placed', delivered: 'Delivered', cancelled: 'Cancelled' })[g.status]}</Badge>
              <Badge>{g.members.length} of {g.max_members || MAX_MEMBERS} people</Badge>
            </div>
            <h1 className="text-3xl sm:text-4xl">{g.restaurant.name}</h1>
            <p className="text-body mt-3">{g.restaurant.area}{g.deliver_to && ` · Deliver to ${labelName(g.deliver_to.label, g.deliver_to.label_name)}, ${g.deliver_to.area}`}</p>
            <p className="text-body mt-1">Split rule: <strong>{splitRuleName(g.split_rule)}</strong></p>
          </div>
          <div className="flex gap-4 sm:gap-5 w-full sm:w-auto">
            {open && <div className="well flex-1 px-5 sm:px-7 py-4"><p className="text-sm text-quiet">{left > 0 ? 'Cut-off in' : 'Cut-off time'}</p><p className="text-2xl font-bold tabular-nums mt-1" data-testid="countdown">{left > 0 ? mmss(left / 1000) : 'passed'}</p></div>}
            <div className="well flex-1 px-5 sm:px-7 py-4"><p className="text-sm text-quiet whitespace-nowrap">Food total</p><p className="text-2xl font-bold tabular-nums mt-1" data-testid="food-total">{rupees(g.food_total)}</p></div>
          </div>
        </div>
        {open && left <= 0 && <p className="note mt-6">The cut-off time has passed, so no more dishes can be added. The host can place the order.</p>}
        {g.status === 'locked' && <p className="note mt-6">The host has locked the cart. No more dishes can be added.</p>}
        {g.status === 'cancelled' && <p className="note note-bad mt-6">The host cancelled this order.</p>}
        {(g.status === 'placed' || g.status === 'delivered') && (
          <div className="mt-7"><GroupLinks gid={gid} show={['pay', 'track', 'confirmed', 'activity']} /></div>)}
        {actionError && <div className="mt-6"><ErrorNote message={actionError} /></div>}
      </Card>

      {(open || g.status === 'locked') && g.is_host && <details className="group mb-8 sm:mb-10"><summary className="btn list-none group-open:shadow-[var(--s-in-2)]">Show the code, link and QR<ChevronDown className="size-4 text-brand-ink transition-transform group-open:rotate-180" aria-hidden /></summary><Card className="mt-6"><SharePanel code={g.share_code} restaurant={g.restaurant.name} /></Card></details>}
      {(open || g.status === 'locked') && !g.is_host && <details className="group mb-8 sm:mb-10"><summary className="btn list-none group-open:shadow-[var(--s-in-2)]">Invite someone else<ChevronDown className="size-4 text-brand-ink transition-transform group-open:rotate-180" aria-hidden /></summary><Card className="mt-6"><SharePanel code={g.share_code} restaurant={g.restaurant.name} /></Card></details>}

      <div className="seg lg:hidden mb-7" role="tablist">
        {(['menu', 'cart'] as const).map(t => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className="flex-1">{t === 'menu' ? 'Menu' : `Cart (${g.members.reduce((n, m) => n + m.items.length, 0)})`}</button>)}
      </div>

      <div className="grid lg:grid-cols-[1.2fr_1fr] gap-10 items-start">
        <div className={`${tab === 'menu' ? 'block' : 'hidden'} lg:block`}>
          <MenuPanel restaurantId={g.restaurant.id} canAdd={open && !!mine && left > 0} onPick={setPicked} />
        </div>
        <div className={`${tab === 'cart' ? 'block' : 'hidden'} lg:block lg:sticky lg:top-28 space-y-7`}>
          <Card>
            <h2 className="text-2xl mb-6">Shared cart</h2>
            {g.members.every(m => m.items.length === 0) && <Empty title="The cart is empty" hint={open ? 'Pick a dish from the menu to add it.' : undefined} />}
            <ul className="space-y-7">
              {g.members.map(m => (
                <li key={m.member_id}>
                  <p className="font-bold flex flex-wrap items-center gap-2.5"><Avatar name={m.name} index={g.members.indexOf(m)} />{m.name}{m.is_me && ' (you)'}{m.role === 'host' && <span className="text-xs font-semibold text-brand-ink">Host</span>}
                    {(open || g.status === 'locked') && (m.done ? <Badge tone="paid" ticked>✓ Done</Badge> : <Badge tone="pending">Adding items</Badge>)}</p>
                  {m.items.length === 0 && <p className="text-sm text-body mt-1 ml-[50px]">No dishes yet</p>}
                  <ul className="mt-2 rows">
                    {m.items.map(i => (
                      <li key={i.id} className="py-3 flex items-center gap-3">
                        <VegDot veg={i.is_veg} />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium leading-snug flex flex-wrap items-center gap-x-2 gap-y-1">{i.qty} × {i.dish} {i.is_shared && <Badge tone="pink">Shared</Badge>}</p>
                          {i.notes && <p className="text-xs text-quiet mt-0.5">Note: {i.notes}</p>}
                        </div>
                        <span className="font-semibold tabular-nums">{rupees(i.qty * i.unit_price)}</span>
                        {m.is_me && open && <button aria-label={`Remove ${i.dish}`} disabled={busy} onClick={() => act(() => removeItem(i.id))} className="disc disc-bad"><Trash2 className="size-4" /></button>}
                      </li>))}
                  </ul>
                </li>))}
            </ul>
            <div className="groove flex justify-between mt-6 pt-5 font-bold text-xl tracking-tight"><span>Food total</span><span className="tabular-nums">{rupees(g.food_total)}</span></div>
            {g.food_total > 0 && <div className="mt-5"><ChargesLines group={g} /></div>}
            {open && mine && (mine.done
              ? <div className="note mt-6 items-center before:hidden"><div className="flex-1 flex flex-wrap items-center justify-between gap-x-4">
                  <span className="font-semibold text-ink">✓ You're done. The group can see it.</span>
                  <button className="link font-semibold cursor-pointer min-h-11" disabled={busy} onClick={() => act(() => setDone(gid, false))}>I want to add more</button></div></div>
              : <Button variant={g.is_host ? 'secondary' : 'primary'} className="w-full mt-6" busy={busy} disabled={mine.items.length === 0 && !g.is_host} onClick={() => act(() => setDone(gid, true), 'Marked as done')}>
                  I'm done adding</Button>)}
            {open && mine && !mine.done && mine.items.length === 0 && !g.is_host && <p className="text-xs text-quiet mt-3 text-center">Add a dish first, then tap Done.</p>}
          </Card>

          {g.is_host && (open || g.status === 'locked') && (
            <Card className="space-y-5">
              <p className="text-xl font-bold tracking-tight">Host controls</p>
              {open && <Button variant="secondary" className="w-full" busy={busy} onClick={() => act(() => lockGroup(gid), 'Cart locked')}>Lock the cart</Button>}
              <a href={hrefFor({ name: 'checkout', gid })} className="btn btn-main w-full">Go to checkout</a>
              <Button variant="danger" className="w-full" onClick={() => setConfirm('cancel')}>Cancel this order</Button>
            </Card>)}
          {!g.is_host && (open || g.status === 'locked') && <Button variant="ghost" className="w-full" onClick={() => setConfirm('leave')}>Leave this group</Button>}
        </div>
      </div>

      {picked && <AddDishModal dish={picked} rule={g.split_rule} onClose={() => setPicked(null)}
        onAdd={(qty, notes, shared) => act(async () => { await addItem(gid, picked.id, qty, notes, shared); setPicked(null); }, 'Added to the cart')} busy={busy} error={actionError} />}
      {confirm && <Modal title={confirm === 'cancel' ? 'Cancel this order?' : 'Leave this group?'} onClose={() => setConfirm(null)}>
        <p className="text-body">{confirm === 'cancel' ? 'Nobody can add dishes or pay after you cancel.' : 'Your dishes are removed from the cart.'}</p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Button variant="danger" busy={busy} onClick={async () => {
            await act(() => (confirm === 'cancel' ? cancelGroup(gid) : leaveGroup(gid)));
            setConfirm(null); if (confirm === 'leave') navigate({ name: 'orders' });
          }}>{confirm === 'cancel' ? 'Yes, cancel the order' : 'Yes, leave'}</Button>
          <Button variant="secondary" onClick={() => setConfirm(null)}>Keep it</Button></div>
      </Modal>}
      {toast.node}
    </div>
  );
}

function MenuPanel({ restaurantId, canAdd, onPick }: { restaurantId: string; canAdd: boolean; onPick: (m: MenuItem) => void }) {
  const menu = useLoad(() => getMenu(restaurantId), [restaurantId]);
  const [q, setQ] = useState('');
  const groups = useMemo(() => {
    const m = new Map<string, MenuItem[]>();
    (menu.data ?? []).filter(i => i.name.toLowerCase().includes(q.trim().toLowerCase())).forEach(i => m.set(i.category, [...(m.get(i.category) ?? []), i]));
    return [...m.entries()];
  }, [menu.data, q]);
  if (menu.loading) return <Spinner label="Loading the menu" />;
  if (menu.error) return <ErrorNote message={menu.error} onRetry={menu.reload} />;
  return (
    <div>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search dishes" aria-label="Search dishes" className={`${inputCls} mb-8`} />
      {groups.length === 0 && <Empty title="No dishes found" />}
      {groups.map(([cat, items]) => (
        <section key={cat} className="mb-10">
          <h2 className="text-2xl mb-5">{cat}</h2>
          <ul className="space-y-5">
            {items.map(i => (
              <li key={i.id} className={`card rounded-[26px] flex items-center gap-4 p-3 pr-4 ${i.is_available ? '' : '[&_.window]:opacity-50 [&_.window]:grayscale'}`}>
                <div className="window window-small size-[72px] shrink-0">{i.image_url && <img src={imgSrc(i.image_url, 160)} alt="" loading="lazy" className="w-full h-full object-cover" />}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2"><VegDot veg={i.is_veg} /><p className="font-semibold leading-snug">{i.name}</p></div>
                  <p className="text-body mt-1 tabular-nums">{rupees(i.price)}</p>
                  {!i.is_available && <p className="text-xs font-semibold text-bad">Not available right now</p>}
                </div>
                <Button variant="secondary" className="btn-small" disabled={!canAdd || !i.is_available} onClick={() => onPick(i)} aria-label={`Add ${i.name}`}>Add</Button>
              </li>))}
          </ul>
        </section>))}
    </div>
  );
}

function AddDishModal({ dish, rule, onClose, onAdd, busy, error }: { dish: MenuItem; rule: Group['split_rule']; onClose: () => void; onAdd: (qty: number, notes: string | null, shared: boolean) => void; busy: boolean; error: string | null }) {
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState('');
  const [shared, setShared] = useState(false);
  return (
    <Modal title={dish.name} onClose={onClose}>
      <p className="text-body tabular-nums text-lg">{rupees(dish.price)} each</p>
      <div className="mt-6 flex items-center justify-between gap-4">
        <span className="font-semibold">Quantity</span>
        <div className="flex items-center gap-3">
          <button aria-label="Fewer" disabled={qty <= 1} onClick={() => setQty(q => q - 1)} className="disc"><Minus className="size-4" /></button>
          <span className="w-8 text-center text-xl font-bold tabular-nums" aria-live="polite">{qty}</span>
          <button aria-label="More" onClick={() => setQty(q => q + 1)} className="disc"><Plus className="size-4" /></button>
        </div>
      </div>
      <div className="mt-6"><Field label="Note for the restaurant (optional)"><input value={notes} maxLength={140} onChange={e => setNotes(e.target.value)} placeholder="For example: less spicy, no onion" className={inputCls} /></Field></div>
      {rule === 'itemised'
        ? <label className="mt-7 flex items-start gap-4 cursor-pointer"><input type="checkbox" checked={shared} onChange={e => setShared(e.target.checked)} className="check" />
            <span><span className="font-semibold block">Shared</span><span className="text-sm text-body">This dish is split equally across everyone in the group.</span></span></label>
        : <p className="mt-6 text-sm text-body">This group splits everything equally, so there is no need to mark dishes as Shared.</p>}
      {error && <div className="mt-6"><ErrorNote message={error} /></div>}
      <div className="mt-8 flex flex-wrap gap-4"><Button busy={busy} onClick={() => onAdd(qty, notes.trim() || null, rule === 'itemised' && shared)}>Add {qty} · {rupees(dish.price * qty)}</Button><Button variant="secondary" onClick={onClose}>Cancel</Button></div>
    </Modal>
  );
}
