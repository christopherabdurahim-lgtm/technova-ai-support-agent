"use client";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { changePassword, updateProfile } from "@/actions/auth";
import { useKeptValues } from "@/hooks/use-kept-values";

export function ProfileForms({ name, phone, email }: { name: string; phone: string; email: string }) {
  const [p, profileAction, pPending] = useActionState(updateProfile, null);
  const [pw, pwAction, pwPending] = useActionState(changePassword, null);
  const [kept, submitProfile] = useKeptValues(profileAction);
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <form action={submitProfile} className="space-y-4 rounded-3xl border border-line p-6">
        <h2 className="font-display text-3xl">Profile</h2>
        <div><label className="label" htmlFor="pf-email">Email</label><input id="pf-email" value={email} disabled className="field opacity-60" /></div>
        <div><label className="label" htmlFor="pf-name">Name</label><input id="pf-name" name="name" defaultValue={kept.name ?? name} className="field" /></div>
        <div><label className="label" htmlFor="pf-phone">Phone</label><input id="pf-phone" name="phone" defaultValue={kept.phone ?? phone} className="field" /></div>
        {p && <p className={p.ok ? "text-sm text-primary" : "text-sm text-red-300"} role="status">{p.message}</p>}
        <button disabled={pPending} className="btn btn-primary">{pPending ? <Loader2 className="size-4 animate-spin" /> : "Save profile"}</button>
      </form>
      <form action={pwAction} className="space-y-4 rounded-3xl border border-line p-6">
        <h2 className="font-display text-3xl">Password</h2>
        <div><label className="label" htmlFor="pw-cur">Current password</label><input id="pw-cur" name="current" type="password" autoComplete="current-password" className="field" /></div>
        <div><label className="label" htmlFor="pw-new">New password</label><input id="pw-new" name="next" type="password" autoComplete="new-password" className="field" /></div>
        {pw && <p className={pw.ok ? "text-sm text-primary" : "text-sm text-red-300"} role="status">{pw.message}</p>}
        <button disabled={pwPending} className="btn btn-ghost">{pwPending ? <Loader2 className="size-4 animate-spin" /> : "Change password"}</button>
      </form>
    </div>
  );
}
