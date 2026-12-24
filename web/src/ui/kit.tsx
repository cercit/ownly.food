import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { AlertCircle, Loader2, X } from 'lucide-react';

export function Button({ variant = 'primary', className = '', busy, children, ...p }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost'; busy?: boolean }) {
  const v = { primary: 'btn-main', secondary: '', danger: 'btn-bad', ghost: 'btn-flat' }[variant];
  return <button {...p} disabled={p.disabled || busy} className={`btn ${v} ${className}`}>
    {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}{children}</button>;
}

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) =>
  <section className={`card p-5 sm:p-8 ${className}`}>{children}</section>;

export const Spinner = ({ label = 'Loading' }: { label?: string }) =>
  <div role="status" className="flex items-center justify-center gap-2 py-16 text-body"><Loader2 className="size-5 animate-spin text-brand-ink" aria-hidden />{label}…</div>;

export const ErrorNote = ({ message, onRetry }: { message: string; onRetry?: () => void }) =>
  <div role="alert" className="note">
    <AlertCircle className="size-5 shrink-0 mt-px text-bad" aria-hidden />
    <div className="flex-1">{message}{onRetry && <button onClick={onRetry} className="link ml-2 py-1.5 -my-1.5 font-semibold cursor-pointer">Try again</button>}</div>
  </div>;

export const Empty = ({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) =>
  <div className="text-center py-14 px-4">
    <p className="text-xl font-bold tracking-tight">{title}</p>
    {hint && <p className="text-body mt-2">{hint}</p>}
    {action && <div className="mt-6 flex justify-center">{action}</div>}
  </div>;

const badgeTone = {
  paid: 'text-ok', pending: 'text-warn', failed: 'text-bad', pink: 'text-brand', neutral: '',
};
/** A small raised chip. The tone is a dot in front of the words; `ticked` words bring their own tick, so they take the colour instead. */
export const Badge = ({ tone = 'neutral', ticked, children }: { tone?: keyof typeof badgeTone; ticked?: boolean; children: ReactNode }) =>
  <span className={`chip ${ticked ? badgeTone[tone] : ''}`}>{!ticked && badgeTone[tone] && <i aria-hidden className={badgeTone[tone]} />}{children}</span>;

export const statusBadge = (s: string | null | undefined) =>
  s === 'paid' ? <Badge tone="paid" ticked>✓ Paid</Badge> : s === 'failed' ? <Badge tone="failed">Failed</Badge> : s === 'refunded' ? <Badge>Refunded</Badge> : <Badge tone="pending">Pending</Badge>;

export const VegDot = ({ veg }: { veg: boolean }) =>
  <span title={veg ? 'Vegetarian' : 'Non-vegetarian'} aria-label={veg ? 'Vegetarian' : 'Non-vegetarian'}
    className={`inline-grid place-items-center size-4 border-2 rounded-sm shrink-0 ${veg ? 'border-[#1c8a5f]' : 'border-[#c0392b]'}`}>
    <span className={`size-2 rounded-full ${veg ? 'bg-[#1c8a5f]' : 'bg-[#c0392b]'}`} /></span>;

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="block"><span className="block text-sm font-semibold text-body mb-2 pl-1">{label}</span>{children}
    {hint && <span className="block text-xs text-quiet mt-2 pl-1">{hint}</span>}</label>;
}
export const inputCls = 'field';

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); prev?.focus?.(); };
  }, [onClose]);
  return <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4" onClick={onClose}>
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}
      className="sheet w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-[32px] sm:rounded-[36px] p-5 pb-7 sm:p-8 outline-none">
      <div className="flex items-center justify-between gap-4 mb-5"><h2 className="text-2xl">{title}</h2>
        <button onClick={onClose} aria-label="Close" className="disc"><X className="size-5" /></button></div>
      {children}
    </div></div>;
}

/** Re-renders every `ms` so countdowns and tracking stay current. */
export function useNow(ms = 1000): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  const show = (m: string) => { setMsg(m); setTimeout(() => setMsg(null), 2500); };
  const node = msg ? <div role="status" className="fixed bottom-24 lg:bottom-8 left-1/2 -translate-x-1/2 z-[80] sheet text-sm font-semibold px-6 py-3 rounded-full">{msg}</div> : null;
  return { show, node };
}

/** Loads async data with loading and error state. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setLoading(true); setError(null);
    fn().then(d => alive && setData(d)).catch(e => alive && setError((e as Error).message)).finally(() => alive && setLoading(false));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { data, error, loading, reload: () => setTick(t => t + 1), setData };
}

export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

/** Five ink colours for the initials (--who-1 to --who-5 in index.css), so people stay easy to tell apart. */
export function Avatar({ name, index = 0 }: { name: string | null; index?: number }) {
  return <span aria-hidden style={{ color: `var(--who-${(index % 5) + 1})`, boxShadow: 'var(--s-up-1)' }} className="size-10 rounded-full grid place-items-center text-xs font-bold shrink-0">
    {(name ?? '?').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()}</span>;
}
