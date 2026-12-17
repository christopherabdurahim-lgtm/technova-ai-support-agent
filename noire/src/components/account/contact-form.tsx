"use client";
import { useActionState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { sendContactMessage } from "@/actions/engagement";
import { useKeptValues } from "@/hooks/use-kept-values";

export function ContactForm({ defaultSubject }: { defaultSubject?: string }) {
  const [state, action, pending] = useActionState(sendContactMessage, null);
  const [kept, submit] = useKeptValues(action);
  const e = state?.errors ?? {};
  if (state?.ok)
    return (
      <div className="glass flex flex-col items-start justify-center rounded-3xl p-10" role="status" data-testid="contact-success">
        <CheckCircle2 className="size-8 text-primary" />
        <p className="mt-6 font-display text-4xl">Message received.</p>
        <p className="mt-3 text-smoke">{state.message}</p>
      </div>
    );
  return (
    <form action={submit} className="glass space-y-5 rounded-3xl p-6 md:p-10" noValidate>
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="grid gap-5 md:grid-cols-2">
        <div><label htmlFor="c-name" className="label">Name</label><input id="c-name" name="name" defaultValue={kept.name} className="field" aria-invalid={!!e.name} />{e.name && <p className="mt-1 text-xs text-red-300">{e.name}</p>}</div>
        <div><label htmlFor="c-email" className="label">Email</label><input id="c-email" name="email" type="email" defaultValue={kept.email} className="field" aria-invalid={!!e.email} />{e.email && <p className="mt-1 text-xs text-red-300">{e.email}</p>}</div>
      </div>
      <div><label htmlFor="c-subject" className="label">Subject</label><input id="c-subject" name="subject" defaultValue={kept.subject ?? defaultSubject} className="field" aria-invalid={!!e.subject} />{e.subject && <p className="mt-1 text-xs text-red-300">{e.subject}</p>}</div>
      <div><label htmlFor="c-message" className="label">Message</label><textarea id="c-message" name="message" rows={6} defaultValue={kept.message} className="field" aria-invalid={!!e.message} />{e.message && <p className="mt-1 text-xs text-red-300">{e.message}</p>}</div>
      {state && !state.ok && <p className="text-sm text-red-300" role="alert">{state.message}</p>}
      <button disabled={pending} className="btn btn-primary w-full md:w-auto" data-testid="contact-submit">{pending ? <Loader2 className="size-4 animate-spin" /> : "Send message"}</button>
    </form>
  );
}
