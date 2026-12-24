import { ArrowLeft } from 'lucide-react';
import { groupActivity } from '../api/ownly-api.ts';
import { dateTime } from '../lib/format.ts';
import { hrefFor } from '../lib/router.ts';
import type { ActivityRow } from '../lib/types.ts';
import { Card, Empty, ErrorNote, Spinner, useLoad } from '../ui/kit.tsx';

type Change = { from?: unknown; to?: unknown };

/** Shown once, without a name: the database works out every share when the host places the order. */
export const SHARES = "Everyone's share was worked out";

/** Turns an audit-log row into a plain sentence, or null for rows not worth showing. */
export function describe(a: ActivityRow): string | null {
  const c = (a.changes ?? {}) as Record<string, unknown>;
  const ch = (k: string) => c[k] as Change | undefined;
  switch (a.table_name) {
    case 'group_orders':
      if (a.action === 'insert') return 'started the group order';
      if (ch('status')) return `changed the order status to ${String(ch('status')!.to)}`;
      return 'updated the order';
    case 'group_members':
      if (a.action === 'insert') return 'joined the group';
      if (ch('status')?.to === 'left') return 'left the group';
      if (ch('status')?.to === 'joined') return 'rejoined the group';
      return 'updated a member';
    case 'order_items':
      if (a.action === 'insert') return `added a dish (quantity ${String(c.qty ?? 1)}${c.is_shared ? ', shared' : ''})`;
      if (a.action === 'delete') return 'removed a dish';
      return 'changed a dish';
    case 'payments':
      if (a.action === 'insert') return SHARES;
      if (ch('status')?.to === 'paid') return 'paid a share';
      return null; // internal adjustments (rounding paise to the host) are not worth a line
    default: return `${a.action} ${a.table_name}`;
  }
}

export function ActivityScreen({ gid }: { gid: string }) {
  const { data, error, loading, reload } = useLoad(() => groupActivity(gid), [gid]);
  if (loading) return <Spinner />;
  if (error) return <ErrorNote message={error} onRetry={reload} />;
  // one line per event: drop hidden rows and repeat "shares worked out" lines (one per person)
  const rows = (data ?? []).map(a => ({ a, text: describe(a) })).filter((r, i, all) => r.text !== null && !(r.text === SHARES && all.slice(0, i).some(p => p.text === SHARES)));
  return (
    <div className="max-w-2xl mx-auto">
      <a href={hrefFor({ name: 'cart', gid })} className="group inline-flex items-center gap-3 text-sm font-semibold text-body no-underline hover:text-brand-ink"><span className="disc"><ArrowLeft className="size-5" aria-hidden /></span>Back to the group order</a>
      <h1 className="text-3xl sm:text-4xl mt-7">Group activity</h1>
      <p className="text-body mt-3 mb-8">Everything that happened in this group order, oldest first. Only members can see it.</p>
      {rows.length === 0 ? <Empty title="Nothing recorded yet" /> : (
        <Card><ol className="rows">
          {rows.map(({ a, text }, i) => (
            <li key={i} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row gap-x-6 gap-y-0.5 justify-between"><span>{text === SHARES ? text : <><strong>{a.is_me ? 'You' : a.who}</strong> {text}</>}</span>
              <time dateTime={a.at} className="text-sm text-quiet shrink-0 tabular-nums">{dateTime(a.at)}</time></li>))}
        </ol></Card>)}
    </div>
  );
}
