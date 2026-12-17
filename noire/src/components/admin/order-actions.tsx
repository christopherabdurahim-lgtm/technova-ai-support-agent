"use client";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { addOrderNote, updateOrder } from "@/actions/admin/orders";
import { STATUS_LABEL_TEXT, PAYMENT_LABEL_TEXT } from "@/lib/order-labels";
import { cn } from "@/lib/utils";

type Props = { id: string; status: string; paymentStatus: string; trackingNumber: string | null; paymentMethod: string };

export function OrderActions(o: Props) {
  const [status, setStatus] = useState(o.status);
  const [payment, setPayment] = useState(o.paymentStatus);
  const [tracking, setTracking] = useState(o.trackingNumber ?? "");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const cancelled = o.status === "cancelled";

  const save = () => {
    if (status === "cancelled" && o.status !== "cancelled" && !confirm("Cancel this order? Reserved stock will be returned to inventory. This cannot be undone.")) return;
    start(async () => {
      const r = await updateOrder({ id: o.id, status: status as "pending", paymentStatus: payment as "unpaid", trackingNumber: tracking });
      setMsg({ ok: r.ok, text: r.message });
    });
  };
  const addNote = () => start(async () => {
    const r = await addOrderNote(o.id, note);
    setMsg({ ok: r.ok, text: r.message });
    if (r.ok) setNote("");
  });

  return (
    <div className="space-y-4">
      <section className="space-y-4 rounded-2xl border border-line p-5">
        <h2 className="text-sm font-medium">Manage order</h2>
        <div>
          <label className="label" htmlFor="o-status">Fulfilment status</label>
          <select id="o-status" value={status} onChange={(e) => setStatus(e.target.value)} disabled={cancelled} className="field" data-testid="order-status">
            {Object.entries(STATUS_LABEL_TEXT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          {cancelled && <p className="mt-1 text-xs text-mist">Cancelled orders are closed and their stock was returned.</p>}
        </div>
        <div>
          <label className="label" htmlFor="o-payment">Payment status</label>
          <select id="o-payment" value={payment} onChange={(e) => setPayment(e.target.value)} className="field" data-testid="order-payment">
            {Object.entries(PAYMENT_LABEL_TEXT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          {o.paymentMethod === "card" && payment !== o.paymentStatus && (
            <p className="mt-1 text-xs text-accent">Card payments are confirmed automatically by the provider. Refunds must also be issued in your Stripe dashboard.</p>
          )}
        </div>
        <div>
          <label className="label" htmlFor="o-tracking">Tracking number</label>
          <input id="o-tracking" value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="e.g. 1Z999AA10123456784" className="field font-mono !text-sm" data-testid="order-tracking" />
        </div>
        <button type="button" onClick={save} disabled={pending} className="btn btn-primary btn-sm w-full" data-testid="order-save">
          {pending ? <Loader2 className="size-4 animate-spin" /> : "Save changes"}
        </button>
        {msg && <p className={cn("text-sm", msg.ok ? "text-emerald-300" : "text-red-300")} role="status" data-testid="order-message">{msg.text}</p>}
      </section>
      <section className="space-y-3 rounded-2xl border border-line p-5">
        <label className="label !mb-0" htmlFor="o-note">Internal note</label>
        <textarea id="o-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} className="field" placeholder="Visible to staff only" data-testid="order-note" />
        <button type="button" onClick={addNote} disabled={pending || note.trim().length < 2} className="btn btn-ghost btn-sm w-full">Add note</button>
      </section>
    </div>
  );
}
