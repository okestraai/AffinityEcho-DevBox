// Shown in place of the admin area once it has locked for lack of use. The member sign-in is
// untouched; an emailed code opens the admin area again.
import { useState } from "react";
import { ShieldCheck, ArrowLeft, Loader2 } from "lucide-react";
import { SendAdminUnlockCode, UnlockAdminSession } from "../../../api/adminSessionApis";

interface AdminUnlockProps {
  email?: string;
  onUnlocked: () => void;
  onLeave: () => void;
}

const messageOf = (error: unknown, fallback: string): string => {
  const msg = (error as { response?: { data?: { message?: unknown } } })?.response?.data?.message;
  return typeof msg === "string" && msg ? msg : fallback;
};

// a***@example.com: enough to know which inbox to check.
export const maskEmail = (email?: string): string => {
  if (!email || !email.includes("@")) return "your email";
  const [name, domain] = email.split("@");
  return `${name.slice(0, 1)}${"*".repeat(Math.max(2, name.length - 1))}@${domain}`;
};

export function AdminUnlock({ email, onUnlocked, onLeave }: AdminUnlockProps) {
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      await SendAdminUnlockCode();
      setSent(true);
      setCode("");
    } catch (e) {
      setError(messageOf(e, "We couldn't send the code. Try again."));
    } finally {
      setBusy(false);
    }
  };

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError("The code is 6 digits.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await UnlockAdminSession(code);
      onUnlocked();
    } catch (err) {
      setError(messageOf(err, "That code is wrong or has expired."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="text-lg font-semibold text-slate-900">Admin area locked</h1>
        <p className="mt-1 text-sm text-slate-600">
          It locked after a period of inactivity. You're still signed in to AffinityEcho. Confirm it's you to open
          the admin area again.
        </p>

        {!sent ? (
          <button
            type="button"
            onClick={send}
            disabled={busy}
            className="mt-5 w-full flex items-center justify-center gap-2 rounded-xl bg-purple-600 text-white text-sm font-semibold py-2.5 hover:bg-purple-700 disabled:opacity-60"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            Email me a code
          </button>
        ) : (
          <form onSubmit={unlock} className="mt-5 space-y-3">
            <label htmlFor="admin-unlock-code" className="block text-sm text-slate-700">
              Enter the 6-digit code we sent to {maskEmail(email)}
            </label>
            <input
              id="admin-unlock-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-center text-lg tracking-[0.4em] focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-purple-600 text-white text-sm font-semibold py-2.5 hover:bg-purple-700 disabled:opacity-60"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              Open admin area
            </button>
            <button
              type="button"
              onClick={send}
              disabled={busy}
              className="w-full text-sm text-purple-700 hover:underline disabled:opacity-60"
            >
              Send a new code
            </button>
          </form>
        )}

        {error && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={onLeave}
          className="mt-5 w-full flex items-center justify-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to AffinityEcho
        </button>
      </div>
    </div>
  );
}
