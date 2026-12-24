import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { getMenu, listRestaurants } from '../api/ownly-api.ts';
import { rupees } from '../lib/format.ts';
import { hrefFor } from '../lib/router.ts';
import { Badge, Card, Empty, ErrorNote, Spinner, VegDot, useLoad } from '../ui/kit.tsx';
import { imgSrc, imgSrcSet } from '../lib/img.ts';

export function MenuScreen({ rid }: { rid: string }) {
  const rest = useLoad(() => listRestaurants('Chennai'), []);
  const menu = useLoad(() => getMenu(rid), [rid]);
  const restaurant = rest.data?.find(r => r.id === rid);
  const groups = useMemo(() => {
    const m = new Map<string, NonNullable<typeof menu.data>>();
    (menu.data ?? []).forEach(i => m.set(i.category, [...(m.get(i.category) ?? []), i]));
    return [...m.entries()];
  }, [menu.data]);

  if (rest.loading || menu.loading) return <Spinner label="Loading menu" />;
  const err = rest.error ?? menu.error;
  if (err) return <ErrorNote message={err} onRetry={() => { rest.reload(); menu.reload(); }} />;
  if (!restaurant) return <Empty title="Restaurant not found" action={<a href={hrefFor({ name: 'explore' })} className="btn">Back to restaurants</a>} />;

  return (
    <div>
      <a href={hrefFor({ name: 'explore' })} className="inline-flex items-center gap-3 text-sm font-semibold text-body no-underline hover:text-brand-ink mb-6"><span className="disc"><ArrowLeft className="size-5" aria-hidden /></span>All restaurants</a>
      <Card className="!p-3 sm:!p-4 mb-10 sm:mb-14">
        <div className="sm:flex">
          <div className="window sm:w-96 aspect-[16/9] sm:aspect-[16/10] shrink-0">{restaurant.image_url && <img src={imgSrc(restaurant.image_url, 640)} srcSet={imgSrcSet(restaurant.image_url, [400, 640, 960])} sizes="(min-width: 640px) 384px, 100vw" fetchPriority="high" alt={restaurant.name} className="absolute inset-0 w-full h-full object-cover" />}</div>
          <div className="p-3 pt-6 pb-4 sm:px-10 sm:py-6 flex-1 self-center">
            <h1 className="text-3xl sm:text-4xl">{restaurant.name}</h1>
            <p className="text-body mt-3">{restaurant.cuisine} · {restaurant.area}</p>
            {restaurant.veg_only && <div className="mt-4"><Badge tone="paid">Veg only</Badge></div>}
            <a href={hrefFor({ name: 'start', rid })} className="btn btn-main mt-6">Start a group order here</a>
          </div>
        </div>
      </Card>
      {groups.length === 0 && <Empty title="No dishes yet" />}
      {groups.map(([cat, items]) => (
        <section key={cat} className="mb-10 sm:mb-14">
          <h2 className="text-2xl mb-5">{cat}</h2>
          <ul className="grid gap-5 sm:gap-7 md:grid-cols-2">
            {items.map(i => (
              <li key={i.id} className={`card rounded-[26px] flex items-center gap-4 p-3 ${i.is_available ? '' : '[&_.window]:opacity-50 [&_.window]:grayscale'}`}>
                <div className="window window-small size-20 shrink-0">{i.image_url && <img src={imgSrc(i.image_url, 160)} alt="" loading="lazy" className="w-full h-full object-cover" />}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2"><VegDot veg={i.is_veg} /><h3 className="leading-snug tracking-tight">{i.name}</h3></div>
                  <p className="font-semibold text-body mt-1 tabular-nums">{rupees(i.price)}</p>
                  {!i.is_available && <p className="text-xs font-semibold text-bad mt-1">Not available right now</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
