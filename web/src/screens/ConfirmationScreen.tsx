import { PartyPopper, Wallet } from 'lucide-react';
import { RouteMap } from '../components/RouteMap.tsx';
import { GroupLinks } from '../components/GroupLinks.tsx';
import { labelName, rupees } from '../lib/format.ts';
import { hrefFor } from '../lib/router.ts';
import { Card, Empty, ErrorNote, Spinner } from '../ui/kit.tsx';
import { ChargesLines, MemberShareRow } from '../components/ShareBreakdown.tsx';
import { SharePanel, useGroup } from '../ui/group.tsx';

export function ConfirmationScreen({ gid }: { gid: string }) {
  const { member: g, preview, error, loading, refresh } = useGroup(gid);
  if (loading && !g) return <Spinner />;
  if (error && !g) return <ErrorNote message={error} onRetry={refresh} />;
  if (preview || !g) return <Empty title="Join this group first" />;
  if (g.status === 'open' || g.status === 'locked') return <Empty title="This order is not placed yet" action={<a href={hrefFor({ name: 'cart', gid })} className="btn">Back to the cart</a>} />;
  if (g.status === 'cancelled') return <Empty title="This order was cancelled" />;
  const total = g.members.reduce((s, m) => s + (m.payment?.total ?? 0), 0);
  const from = g.restaurant.lat != null && g.restaurant.lng != null ? { lat: +g.restaurant.lat, lng: +g.restaurant.lng } : null;
  const to = g.deliver_to?.lat != null && g.deliver_to?.lng != null ? { lat: +g.deliver_to.lat, lng: +g.deliver_to.lng } : null;

  return (
    <div className="max-w-3xl mx-auto space-y-7 sm:space-y-9">
      <div className="card rounded-[34px] sm:rounded-[44px] text-center p-6 py-9 sm:p-12">
        <div className="dial mx-auto size-40" aria-hidden><span><PartyPopper className="size-11" strokeWidth={1.6} /></span><svg viewBox="0 0 100 100" style={{ strokeDasharray: 'none', strokeWidth: 3 }}><circle cx="50" cy="50" r="42" /></svg></div>
        <h1 className="text-4xl sm:text-5xl mt-7">Order placed!</h1>
        <p className="text-body mt-4">{g.restaurant.name}{g.deliver_to && ` · Deliver to ${labelName(g.deliver_to.label, g.deliver_to.label_name)}, ${g.deliver_to.area}`}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <a href={hrefFor({ name: 'pay', gid })} className="btn btn-main"><Wallet className="size-4" aria-hidden />Pay my share</a>
        </div>
        <div className="mt-6 flex justify-center [&>nav]:justify-center"><GroupLinks gid={gid} show={['track', 'activity', 'orders']} /></div>
      </div>

      {from && to && <Card>
        <h2 className="text-2xl mb-5">On the map</h2>
        <RouteMap from={from} to={to} progress={g.status === 'delivered' ? 1 : 0} fromLabel={g.restaurant.name.split(' - ')[0]} toLabel={g.deliver_to ? `${labelName(g.deliver_to.label, g.deliver_to.label_name)}, ${g.deliver_to.area}` : 'You'} />
        <p className="text-xs text-quiet mt-4">{Number(g.charges.distance_km).toFixed(1)} km. The delivery pin shows the middle of the area, not the exact address.</p>
      </Card>}

      <Card>
        <h2 className="text-2xl mb-5">Who ordered what</h2>
        <ul className="grid gap-5 sm:gap-6 md:grid-cols-2">{g.members.map((m, i) => <MemberShareRow key={m.member_id} member={m} index={i} />)}</ul>
        <div className="mt-6"><ChargesLines group={g} /></div>
        <div className="flex justify-between mt-6 px-5 sm:px-6 font-bold text-xl tracking-tight"><span>Whole bill</span><span className="tabular-nums" data-testid="bill-total">{rupees(total)}</span></div>
      </Card>

      <Card>
        <h2 className="text-2xl">Tracking link</h2>
        <p className="text-body mt-3 mb-7">Anyone in the group can open this link to see the order and track it.</p>
        <SharePanel code={g.share_code} restaurant={g.restaurant.name} />
      </Card>
    </div>
  );
}
