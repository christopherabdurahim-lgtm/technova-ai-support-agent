"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Loader2 } from "lucide-react";
import { login, register } from "@/actions/auth";

export function AuthForm({ mode, next, email }: { mode: "login" | "register"; next?: string; email?: string }) {
  const [state, action, pending] = useActionState(mode === "login" ? login : register, null);
  // React resets a form after its action runs; keep what was typed (except the password) on errors.
  const [values, setValues] = useState({ name: "", email: email ?? "" });
  const submit = (fd: FormData) => {
    setValues({ name: String(fd.get("name") ?? ""), email: String(fd.get("email") ?? "") });
    action(fd);
  };
  const e = state?.errors ?? {};
  return (
    <form action={submit} className="space-y-5" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      {mode === "register" && (
        <div>
          <label htmlFor="name" className="label">Full name</label>
          <input id="name" name="name" autoComplete="name" defaultValue={values.name} required className="field" aria-invalid={!!e.name} />
          {e.name && <p className="mt-1 text-xs text-red-300">{e.name}</p>}
        </div>
      )}
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" defaultValue={values.email} required className="field" aria-invalid={!!e.email} data-testid="auth-email" />
        {e.email && <p className="mt-1 text-xs text-red-300">{e.email}</p>}
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input id="password" name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required className="field" aria-invalid={!!e.password} data-testid="auth-password" />
        {e.password ? <p className="mt-1 text-xs text-red-300">{e.password}</p> : mode === "register" && <p className="mt-1 text-xs text-mist">At least 8 characters, with a letter and a number.</p>}
      </div>
      {state && !state.ok && <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-200" role="alert" data-testid="auth-error">{state.message}</p>}
      <button disabled={pending} className="btn btn-primary h-14 w-full" data-testid="auth-submit">
        {pending ? <Loader2 className="size-4 animate-spin" /> : mode === "login" ? "Sign in" : "Create account"}
      </button>
      <p className="text-center text-sm text-smoke">
        {mode === "login" ? <>New to the house? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link-underline text-bone">Create an account</Link></> : <>Already a member? <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link-underline text-bone">Sign in</Link></>}
      </p>
    </form>
  );
}
