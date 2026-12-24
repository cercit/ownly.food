import { rupees, splitRuleName } from '../lib/format.ts';
import type { Group, GroupMember } from '../lib/types.ts';
import { Avatar, statusBadge } from '../ui/kit.tsx';

const Line = ({ label, value, strong, hint }: { label: string; value: number; strong?: boolean; hint?: string }) => (
  <div className={`flex items-baseline justify-between gap-4 py-2 ${strong ? 'text-lg font-bold groove mt-1 pt-3' : ''}`}>
    <span className={strong ? '' : 'text-body'}>{label}{hint && <span className="block text-xs text-quiet font-normal">{hint}</span>}</span>
    <span className="tabular-nums font-semibold" data-amount>{rupees(value)}</span>
  </div>
);

/**
 * Delivery, packaging and taxes, worked out by the database (nobody types them).
 * While the cart is open or locked they update as dishes are added; once placed they are fixed.
 */
export function ChargesLines({ group }: { group: Group }) {
  const n = group.members.length;
  const c = group.charges;
  const live = group.status === 'open' || group.status === 'locked';
  const km = Number(c.distance_km ?? 0);
  return (
    <div className="well px-5 sm:px-6 py-4" data-testid="charges">
      <p className="text-sm font-semibold text-body mb-1">
        {live ? 'Charges so far (final when the host places the order)' : 'Charges for this order'}, split equally across {n} {n === 1 ? 'person' : 'people'}
      </p>
      <Line label="Delivery" value={c.delivery} hint={`${km.toFixed(1)} km${c.per_km ? ` × ${rupees(c.per_km)} per km` : ''}${live && c.pinned === false ? ' (from the middle of the delivery area)' : ''}`} />
      <Line label="Packaging" value={c.packaging} hint={live && c.packaging_per_item ? `${c.dishes ?? 0} ${c.dishes === 1 ? 'dish' : 'dishes'} × ${rupees(c.packaging_per_item)}` : undefined} />
      <Line label="Taxes" value={c.taxes} hint="GST 5% on the food" />
      <Line label="Total charges" value={c.total} strong />
    </div>
  );
}

/** One person's share, exactly as the database worked it out. Nothing is recalculated here. */
export function ShareBreakdown({ group, member }: { group: Group; member: GroupMember }) {
  const p = member.payment;
  if (!p) return <p className="text-body">Shares appear here once the host places the order.</p>;
  return (
    <div data-testid="share-breakdown">
      <p className="text-sm text-body mb-2">Split rule: <strong className="text-ink">{splitRuleName(group.split_rule)}</strong></p>
      {group.split_rule === 'equal'
        ? <Line label="Your equal share of the food" value={p.food} />
        : <>
            <Line label="Your own dishes" value={p.food} />
            <Line label="Your share of shared dishes" value={p.shared_share} hint="Shared dishes are split equally" />
          </>}
      <Line label="Your share of Rapido's charges" value={p.charges_share} />
      {p.tax_share > 0 && <Line label="Your share of taxes" value={p.tax_share} />}
      <Line label="You pay" value={p.total} strong />
    </div>
  );
}

/** Everyone's food and share with Paid or Pending, from the database. */
export function MemberShareRow({ member, index }: { member: GroupMember; index?: number }) {
  const p = member.payment;
  return (
    <li className="well p-5" data-testid="member-share">
      <div className="flex items-center justify-between gap-2">
        <p className="font-bold flex flex-wrap items-center gap-x-2 gap-y-1"><Avatar name={member.name} index={index} />{member.name}{member.is_me && ' (you)'}{member.role === 'host' && <span className="text-xs font-semibold text-brand-ink">Host</span>}</p>
        {p ? statusBadge(p.status) : null}
      </div>
      {p?.status === 'paid' && p.method === 'cash' && (
        <p className="text-xs font-semibold mt-3" data-testid="cash-status">
          Paid in cash to the host · {p.cash_passed_on
            ? <span className="text-ok">✓ Passed on to the restaurant</span>
            : <span className="text-warn">Host has not passed it on yet</span>}</p>)}
      <ul className="text-sm text-body mt-3 space-y-0.5">
        {member.items.length === 0 && <li>No dishes</li>}
        {member.items.map(i => <li key={i.id}>{i.qty} × {i.dish}{i.is_shared ? ' (shared)' : ''}</li>)}
      </ul>
      {p && (
        <dl className="grid grid-cols-3 gap-2 text-sm mt-4 tabular-nums">
          <div><dt className="text-xs text-quiet">Food</dt><dd className="font-semibold" data-field="food">{rupees(p.food)}</dd></div>
          <div><dt className="text-xs text-quiet">Shared</dt><dd className="font-semibold" data-field="shared">{rupees(p.shared_share)}</dd></div>
          <div><dt className="text-xs text-quiet">Charges</dt><dd className="font-semibold" data-field="charges">{rupees(p.charges_share)}</dd></div>
          <div className="col-span-3 flex justify-between groove mt-1 pt-3"><dt className="font-bold">Total</dt><dd className="font-bold" data-field="total">{rupees(p.total)}</dd></div>
        </dl>)}
    </li>
  );
}
