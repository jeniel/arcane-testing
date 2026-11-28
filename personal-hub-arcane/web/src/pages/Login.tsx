import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";

function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5 py-16">
      <div className="w-full max-w-md">
        <Link to="/" className="font-heading text-sm font-bold">
          My Personal Digital Hub
        </Link>
        <div className="surface mt-4 p-6">
          <h1 className="font-heading text-xl font-bold">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
          <div className="mt-5 space-y-3">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login, register, user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [notice, setNotice] = useState("");

  const from = (location.state as any)?.from ?? "/admin";

  useEffect(() => {
    if (!loading && user) navigate(from, { replace: true });
  }, [loading, user, from, navigate]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "login") {
        await login(email, password);
        navigate(from, { replace: true });
      } else if (mode === "register") {
        const result = await register(email, password, "");
        if (result.needsVerification) {
          setNotice("Check your email for the verification link, then sign in.");
          setMode("login");
        } else {
          navigate(from, { replace: true });
        }
      } else {
        await api.auth.requestReset(email);
        setNotice("If that address has an account, a reset link is on its way.");
      }
    } catch (problem: any) {
      setError(problem?.message ?? "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard
      title={mode === "register" ? "Create your account" : mode === "forgot" ? "Reset your password" : "Sign in"}
      subtitle={
        mode === "register"
          ? "The first account needs an administrator; later accounts start without dashboard access."
          : "Manage your hub from the dashboard."
      }
    >
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium">Email</label>
          <input
            className="field-input"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
          />
        </div>

        {mode !== "forgot" ? (
          <div>
            <label className="mb-1.5 block text-xs font-medium">Password</label>
            <input
              className="field-input"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
            />
          </div>
        ) : null}

        {error ? <p className="text-xs text-destructive">{error}</p> : null}
        {notice ? <p className="text-xs text-accent">{notice}</p> : null}

        <button type="submit" className="btn w-full" disabled={busy}>
          {busy ? "Working…" : mode === "register" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
        {mode === "login" ? (
          <>
            <button type="button" className="hover:text-accent" onClick={() => setMode("register")}>
              Create an account
            </button>
            <button type="button" className="hover:text-accent" onClick={() => setMode("forgot")}>
              Forgot password
            </button>
          </>
        ) : (
          <button type="button" className="hover:text-accent" onClick={() => setMode("login")}>
            Back to sign in
          </button>
        )}
      </div>
    </AuthCard>
  );
}

export function ResetPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.auth.resetPassword(token, password);
      navigate("/login", { replace: true });
    } catch (problem: any) {
      setError(problem?.message ?? "Could not reset the password");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard title="Choose a new password" subtitle="The link is valid for one hour.">
      {token ? (
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium">New password</label>
            <input
              className="field-input"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
          <button type="submit" className="btn w-full" disabled={busy}>
            {busy ? "Saving…" : "Set password"}
          </button>
        </form>
      ) : (
        <p className="text-sm text-destructive">This link is missing its token.</p>
      )}
    </AuthCard>
  );
}

export function VerifyPage() {
  const [params] = useSearchParams();
  const [state, setState] = useState<"working" | "done" | "error">("working");
  const [message, setMessage] = useState("");
  const token = params.get("token") ?? "";

  useEffect(() => {
    if (!token) {
      setState("error");
      setMessage("This link is missing its token.");
      return;
    }
    api.auth
      .verify(token)
      .then(() => setState("done"))
      .catch((problem) => {
        setState("error");
        setMessage(problem?.message ?? "That link is no longer valid");
      });
  }, [token]);

  return (
    <AuthCard title="Email verification">
      {state === "working" ? <p className="text-sm text-muted-foreground">Verifying…</p> : null}
      {state === "done" ? (
        <p className="text-sm">
          Your email is verified. <Link to="/admin" className="text-accent underline">Open the dashboard</Link>
        </p>
      ) : null}
      {state === "error" ? <p className="text-sm text-destructive">{message}</p> : null}
    </AuthCard>
  );
}