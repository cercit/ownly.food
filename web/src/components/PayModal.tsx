import { useState } from 'react';
import { Banknote, Building2, CreditCard, QrCode, Smartphone } from 'lucide-react';
import { DEMO_PAYMENT_NOTE } from '../lib/config.ts';
import { rupees } from '../lib/format.ts';
import type { PayMethod, PaymentMethodRow } from '../lib/types.ts';
import { Button, ErrorNote, Modal } from '../ui/kit.tsx';

const TABS: { key: PayMethod | 'qr'; label: string; icon: typeof Smartphone }[] = [
  { key: 'upi', label: 'UPI apps', icon: Smartphone }, { key: 'qr', label: 'QR', icon: QrCode },
  { key: 'card', label: 'Card', icon: CreditCard }, { key: 'netbanking', label: 'Netbanking', icon: Building2 },
  { key: 'cash', label: 'Paid the host in cash', icon: Banknote },
];

type Phase = 'choose' | 'failed' | 'paid';

/**
 * Razorpay-style demo payment. Only a method type goes to the database. No card number, CVV or UPI PIN is ever asked for.
 * `pay` does the real call (pay my share, or pass on collected cash). `allowCash` hides "Paid the host in cash" for the host.
 */
export function PayModal({ title = 'Pay your share', amount, saved, allowCash = true, failNote = 'Your share is still Pending.', pay, onClose, onPaid }: {
  title?: string; amount: number; saved: PaymentMethodRow[]; allowCash?: boolean; failNote?: string;
  pay: (method: PayMethod) => Promise<{ reference: string }>; onClose: () => void; onPaid: () => void;
}) {
  const tabs = TABS.filter(t => allowCash || t.key !== 'cash');
  const [tab, setTab] = useState<PayMethod | 'qr'>('upi');
  const [phase, setPhase] = useState<Phase>('choose');
  const [busy, setBusy] = useState(false);
  const [ref, setRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const method: PayMethod = tab === 'qr' ? 'upi' : tab;
  const mine = saved.filter(s => s.type === method);

  const succeed = async () => {
    setBusy(true); setError(null);
    try { const r = await pay(method); setRef(r.reference); setPhase('paid'); onPaid(); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <Modal title={phase === 'paid' ? 'Payment successful' : title} onClose={onClose}>
      <p className="note" data-testid="demo-note">{DEMO_PAYMENT_NOTE}</p>
      <p className="mt-6 text-4xl font-bold tracking-tight tabular-nums">{rupees(amount)}</p>

      {phase === 'paid' && <div className="mt-4">
        <p className="text-ok font-semibold">Paid. Reference <span className="tabular-nums">{ref}</span></p>
        <div className="mt-7"><Button onClick={onClose}>Done</Button></div></div>}

      {phase === 'failed' && <div className="mt-6 space-y-7">
        <ErrorNote message={`The payment failed. ${failNote} Nothing was charged.`} />
        <div className="flex flex-wrap gap-4"><Button onClick={() => setPhase('choose')}>Retry</Button><Button variant="secondary" onClick={onClose}>Close</Button></div></div>}

      {phase === 'choose' && <>
        <div role="tablist" aria-label="Payment method" className="mt-6 flex flex-wrap gap-3">
          {tabs.map(t => { const I = t.icon; return (
            <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)} className="pick px-4"><I className="size-4" aria-hidden />{t.label}</button>); })}
        </div>
        <div className="well mt-6 px-6 py-5 text-sm text-body min-h-24">
          {tab === 'upi' && <p>Pretend to approve this payment in your UPI app. You do not enter a PIN here.</p>}
          {tab === 'qr' && <p>Pretend to scan a QR code with any UPI app. No real code is shown in this demo.</p>}
          {tab === 'card' && <p>Pretend to pay with a card. No card number, expiry or CVV is asked for here.</p>}
          {tab === 'netbanking' && <p>Pretend to approve this in your bank's page. No login is asked for here.</p>}
          {tab === 'cash' && <p>Choose this if you handed the host cash, outside the app. The host then passes it on to the restaurant in the app.</p>}
          {mine.length > 0 && tab !== 'cash' && tab !== 'qr' && <p className="mt-2">Saved: {mine.map(m => m.display_label).join(', ')}</p>}
        </div>
        {error && <div className="mt-6"><ErrorNote message={error} /></div>}
        <div className="mt-8 flex flex-wrap gap-4">
          <Button busy={busy} onClick={succeed}>Simulate success</Button>
          <Button variant="danger" disabled={busy} onClick={() => setPhase('failed')}>Simulate failure</Button>
        </div>
      </>}
    </Modal>
  );
}
