import { lazy, Suspense, useEffect } from 'react';
import { Spinner } from './ui/kit.tsx';
import { AuthProvider } from './lib/auth.tsx';
import { navigateHash, useRoute } from './lib/router.ts';
import { Layout, RequireSignIn } from './components/Layout.tsx';
import { ExploreScreen } from './screens/ExploreScreen.tsx';
const MenuScreen = lazy(() => import('./screens/MenuScreen.tsx').then(m => ({ default: m.MenuScreen })));
const SignInScreen = lazy(() => import('./screens/SignInScreen.tsx').then(m => ({ default: m.SignInScreen })));
const ProfileScreen = lazy(() => import('./screens/ProfileScreen.tsx').then(m => ({ default: m.ProfileScreen })));
const StartGroupScreen = lazy(() => import('./screens/StartGroupScreen.tsx').then(m => ({ default: m.StartGroupScreen })));
const JoinScreen = lazy(() => import('./screens/JoinScreen.tsx').then(m => ({ default: m.JoinScreen })));
const CartScreen = lazy(() => import('./screens/CartScreen.tsx').then(m => ({ default: m.CartScreen })));
const CheckoutScreen = lazy(() => import('./screens/CheckoutScreen.tsx').then(m => ({ default: m.CheckoutScreen })));
const ConfirmationScreen = lazy(() => import('./screens/ConfirmationScreen.tsx').then(m => ({ default: m.ConfirmationScreen })));
const PayScreen = lazy(() => import('./screens/PayScreen.tsx').then(m => ({ default: m.PayScreen })));
const TrackScreen = lazy(() => import('./screens/TrackScreen.tsx').then(m => ({ default: m.TrackScreen })));
const OrdersScreen = lazy(() => import('./screens/OrdersScreen.tsx').then(m => ({ default: m.OrdersScreen })));
const ActivityScreen = lazy(() => import('./screens/ActivityScreen.tsx').then(m => ({ default: m.ActivityScreen })));

function Screen() {
  const route = useRoute();
  let body;
  switch (route.name) {
    case 'menu': body = <MenuScreen rid={route.rid} />; break;
    case 'signin': body = <SignInScreen next={route.next} />; break;
    case 'profile': body = <RequireSignIn why="Sign in to see your profile."><ProfileScreen /></RequireSignIn>; break;
    case 'start': body = <RequireSignIn why="Sign in to start a group order."><StartGroupScreen rid={route.rid} /></RequireSignIn>; break;
    case 'join': body = <JoinScreen code={route.code} />; break;
    case 'cart': body = <RequireSignIn why="Sign in to see this group order."><CartScreen gid={route.gid} /></RequireSignIn>; break;
    case 'checkout': body = <RequireSignIn><CheckoutScreen gid={route.gid} /></RequireSignIn>; break;
    case 'confirmed': body = <RequireSignIn><ConfirmationScreen gid={route.gid} /></RequireSignIn>; break;
    case 'pay': body = <RequireSignIn><PayScreen gid={route.gid} /></RequireSignIn>; break;
    case 'track': body = <RequireSignIn><TrackScreen gid={route.gid} /></RequireSignIn>; break;
    case 'activity': body = <RequireSignIn><ActivityScreen gid={route.gid} /></RequireSignIn>; break;
    case 'orders': body = <RequireSignIn why="Sign in to see your orders."><OrdersScreen /></RequireSignIn>; break;
    default: body = <ExploreScreen />;
  }
  return <Layout route={route}><Suspense fallback={<Spinner />}>{body}</Suspense></Layout>;
}

export default function App() {
  // A shared link looks like site?join=CODE. Move it to the join screen and tidy the address bar.
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get('join');
    if (raw !== null) {
      window.history.replaceState(null, '', window.location.pathname);
      navigateHash(`#/join/${encodeURIComponent(raw.trim())}`);
    }
  }, []);
  return <AuthProvider><Screen /></AuthProvider>;
}
