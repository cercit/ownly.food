import { CircleCheckBig, History, MapPinned, ReceiptText, Wallet } from 'lucide-react';
import { hrefFor } from '../lib/router.ts';

const LINKS = {
  pay: { label: 'My share and pay', icon: Wallet },
  track: { label: 'Track the order', icon: MapPinned },
  confirmed: { label: 'Order confirmation', icon: CircleCheckBig },
  activity: { label: 'Group activity', icon: History },
  orders: { label: 'All orders', icon: ReceiptText },
} as const;
type LinkKey = keyof typeof LINKS;

/** Pill buttons with icons for moving between the screens of a placed group order. */
export function GroupLinks({ gid, show }: { gid: string; show: LinkKey[] }) {
  return (
    <nav aria-label="This group order" className="flex flex-wrap gap-3 sm:gap-4">
      {show.map(k => {
        const { label, icon: Icon } = LINKS[k];
        const href = k === 'orders' ? hrefFor({ name: 'orders' }) : hrefFor({ name: k, gid });
        return (
          <a key={k} href={href} className="btn btn-small">
            <Icon className="size-4 text-brand-ink" aria-hidden />{label}
          </a>);
      })}
    </nav>
  );
}
