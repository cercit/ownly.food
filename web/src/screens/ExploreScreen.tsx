import { useMemo, useState } from 'react';
import { ChevronRight, Leaf, UsersRound } from 'lucide-react';
import { listRestaurants } from '../api/ownly-api.ts';
import { CHENNAI_AREAS } from '../lib/config.ts';
import { hrefFor } from '../lib/router.ts';
import { Badge, Empty, ErrorNote, useLoad } from '../ui/kit.tsx';
import { imgSrc, imgSrcSet } from '../lib/img.ts';

const hhmm = (t: string | null) => (t ? t.slice(0, 5) : '');

export function ExploreScreen() {
  const { data, error, loading, reload } = useLoad(() => listRestaurants('Chennai'), []);
  const [area, setArea] = useState<string>('All');
  const [cuisine, setCuisine] = useState<string>('All');
  const [vegOnly, setVegOnly] = useState(false);

  const cuisines = useMemo(() => ['All', ...new Set((data ?? []).flatMap(r => r.cuisine.split('/').map(c => c.trim())))].sort((a, b) => (a === 'All' ? -1 : b === 'All' ? 1 : a.localeCompare(b))), [data]);
  const shown = (data ?? []).filter(r =>
    (area === 'All' || r.area === area) &&
    (cuisine === 'All' || r.cuisine.split('/').map(c => c.trim()).includes(cuisine)) &&
    (!vegOnly || r.veg_only));

  return (
    <div>
      <div className="card flex items-center justify-between gap-12 rounded-[34px] sm:rounded-[44px] p-6 sm:p-12 mb-8 sm:mb-12">
       <div>
        <p className="text-sm sm:text-lg font-semibold text-balance text-brand-ink">A new way to order together · Chennai concept</p>
        <h1 className="text-4xl max-[380px]:text-[2.2rem] sm:text-5xl mt-3"><span className="text-brand-ink">Order together.</span> <br className="sm:hidden" />Pay your share.</h1>
        <p className="text-body mt-4 text-base sm:text-lg max-w-xl">Pick a restaurant, start a group order and share the code. Everyone adds their own food and pays their own share.</p>
       </div>
        <div className="dial hidden md:grid" aria-hidden><span><UsersRound className="size-14" strokeWidth={1.5} /></span><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" pathLength="100" /></svg></div>
      </div>

      <div className="flex flex-nowrap sm:flex-wrap items-center gap-3.5 -my-1 py-3 overflow-x-auto sm:overflow-visible -mx-[18px] px-[18px] sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Filter by area">
        {['All', ...CHENNAI_AREAS].map(a => (
          <button key={a} onClick={() => setArea(a)} aria-pressed={area === a} className="pick">{a === 'All' ? 'All areas' : a}</button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-7 gap-y-3 mt-4 mb-8 sm:mb-10">
        <label className="text-sm font-semibold text-body flex items-center gap-3 w-full sm:w-auto">Cuisine
          <select value={cuisine} onChange={e => setCuisine(e.target.value)} className="field min-h-12 flex-1 sm:w-auto">
            {cuisines.map(c => <option key={c}>{c}</option>)}</select></label>
        <label className="text-sm font-semibold text-body flex items-center gap-2.5 cursor-pointer min-h-11">
          <input type="checkbox" checked={vegOnly} onChange={e => setVegOnly(e.target.checked)} className="check" />
          <Leaf className="size-4 text-ok" aria-hidden /> Veg only</label>
      </div>

      {loading && <ul className="grid gap-6 sm:gap-9 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading restaurants">
        {[0, 1, 2].map(i => (
          <li key={i} className="card p-3" aria-hidden>
            <div className="well aspect-[16/10] rounded-[20px] animate-pulse" />
            <div className="p-3 pt-5"><div className="well h-5 w-2/3" /><div className="well h-4 w-1/2 mt-3" /><div className="well h-11 mt-5" /></div>
          </li>))}
      </ul>}
      {error && <ErrorNote message={error} onRetry={reload} />}
      {!loading && !error && shown.length === 0 && <Empty title="No restaurants match" hint="Try another area or cuisine." />}
      <ul className="grid gap-6 sm:gap-9 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((r, idx) => (
          <li key={r.id} className="card p-3 flex flex-col">
            <div className="window aspect-[16/10] rounded-[20px]">
              {r.image_url && <img src={imgSrc(r.image_url, 640)} srcSet={imgSrcSet(r.image_url, [400, 480, 640, 800, 960])} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" alt={r.name} width={640} height={400} loading={idx < 3 ? 'eager' : 'lazy'} fetchPriority={idx === 0 ? 'high' : 'auto'} className="absolute inset-0 w-full h-full object-cover" />}
            </div>
            <div className="p-3 pt-5 flex-1 flex flex-col">
              <div className="flex items-start justify-between gap-2.5 max-[380px]:flex-col">
                <h2 className="text-xl">{r.name}</h2>
                {r.veg_only && <Badge tone="paid">Veg only</Badge>}
              </div>
              <p className="text-sm text-body mt-2">{r.cuisine} · {r.area}</p>
              {r.opens_at && r.closes_at && <p className="text-sm text-quiet mt-0.5">Open {hhmm(r.opens_at)} to {hhmm(r.closes_at)}</p>}
              <div className="grid grid-cols-[1fr_1.35fr] gap-3.5 pt-5 mt-auto">
                <a href={hrefFor({ name: 'menu', rid: r.id })} className="btn btn-small px-2">View menu</a>
                <a href={hrefFor({ name: 'start', rid: r.id })} className="btn btn-small px-2 text-brand-ink">Start group order</a>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
