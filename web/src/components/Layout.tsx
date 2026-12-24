import type { ReactNode } from 'react';
import { Compass, Hash, Receipt, UsersRound, UserRound } from 'lucide-react';
import { needsDetails, useAuth } from '../lib/auth.tsx';
import { SignInScreen } from '../screens/SignInScreen.tsx';
import { hrefFor, type Route } from '../lib/router.ts';
import { Button, Card, Spinner } from '../ui/kit.tsx';

const NAV = [
  { key: 'explore', label: 'Explore', icon: Compass, route: { name: 'explore' } as Route, match: ['explore', 'menu'] },
  { key: 'start', label: 'Start group order', short: 'Start', icon: UsersRound, route: { name: 'start' } as Route, match: ['start', 'cart', 'checkout', 'confirmed', 'pay', 'track', 'activity'] },
  { key: 'join', label: 'Join', icon: Hash, route: { name: 'join' } as Route, match: ['join'] },
  { key: 'orders', label: 'Orders', icon: Receipt, route: { name: 'orders' } as Route, match: ['orders'] },
  { key: 'profile', label: 'Profile', icon: UserRound, route: { name: 'profile' } as Route, match: ['profile', 'signin'] },
];

export function Layout({ route, children }: { route: Route; children: ReactNode }) {
  const { user, profile } = useAuth();
  const initial = (profile?.full_name || user?.email || '?').charAt(0).toUpperCase();
  return (
    <div className="min-h-screen flex flex-col">
      <header className="app-top sticky top-0 z-40">
        <div className="wrap h-[72px] lg:h-20 flex items-center justify-between gap-4">
          <a href={hrefFor({ name: 'explore' })} className="flex items-center gap-3 no-underline max-[380px]:gap-2.5">
            <img src={`${import.meta.env.BASE_URL}ownly-logo.jpg`} alt="Ownly" className="size-11 rounded-full object-cover shadow-[var(--s-up-1)]" />
            <span className="leading-tight">
              <span className="block text-xl max-[380px]:text-lg font-bold tracking-tight text-ink whitespace-nowrap"><span className="text-brand-ink">ownly</span> together</span>
              <span className="block text-[13px] text-quiet">Chennai</span>
            </span>
          </a>
          <nav aria-label="Main" className="seg hidden lg:flex">
            {NAV.map(n => (
              <a key={n.key} href={hrefFor(n.route)} aria-current={n.match.includes(route.name) ? 'page' : undefined}>{n.label}</a>
            ))}
          </nav>
          {user
            ? <a href={hrefFor({ name: 'profile' })} className="flex items-center gap-3 no-underline text-ink" aria-label="Your profile">
                <span className="disc font-bold text-brand-ink">{initial}</span>
                <span className="hidden sm:inline text-sm font-semibold max-w-[120px] truncate">{profile?.full_name}</span></a>
            : <a href={hrefFor({ name: 'signin' })} className={`btn whitespace-nowrap max-[380px]:px-4 ${route.name === 'explore' ? 'btn-main' : ''}`}>Sign in</a>}
        </div>
      </header>
      <main className="flex-1 wrap pt-6 sm:pt-10 pb-14">{children}</main>
      <nav aria-label="Main" className="app-tabs lg:hidden fixed bottom-0 inset-x-0 z-[65] pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5 h-16">
          {NAV.map(n => {
            const on = n.match.includes(route.name); const Icon = n.icon;
            return <a key={n.key} href={hrefFor(n.route)} aria-current={on ? 'page' : undefined}
              className="flex flex-col items-center justify-center gap-px">
              <span><Icon className="size-[22px]" aria-hidden /></span>{n.short ?? n.label}</a>;
          })}
        </div>
      </nav>
    </div>
  );
}

/** Wraps a screen that needs a signed-in person. */
export function RequireSignIn({ children, why = 'Sign in to continue.' }: { children: ReactNode; why?: string }) {
  const { user, profile, loading } = useAuth();
  if (loading) return <Spinner />;
  // Name and mobile are required: anyone who hasn't given them is asked once before going on.
  if (user && needsDetails(profile)) return <SignInScreen next={window.location.hash || '#/'} />;
  if (!user) return (
    <Card className="max-w-md mx-auto text-center">
      <h1 className="text-3xl">Sign in first</h1>
      <p className="text-body mt-3">{why} We email you a 6-digit code. No password.</p>
      <div className="mt-7 mb-1 flex justify-center">
        <a href={hrefFor({ name: 'signin', next: window.location.hash || '#/' })} className="no-underline"><Button>Sign in with email</Button></a>
      </div>
    </Card>
  );
  return <>{children}</>;
}
