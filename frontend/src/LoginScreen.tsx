import { useState, type FormEvent } from "react";
import { api, BACKEND_URL } from "./api.ts";

type Props = { onLogin: (token: string) => void };
type Tab = "email" | "phone";

export default function LoginScreen({ onLogin }: Props) {
  const [tab, setTab] = useState<Tab>("email");

  return (
    <section className="card">
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "email"} className={tab === "email" ? "tab active" : "tab"} onClick={() => setTab("email")}>
          Email
        </button>
        <button role="tab" aria-selected={tab === "phone"} className={tab === "phone" ? "tab active" : "tab"} onClick={() => setTab("phone")}>
          Phone
        </button>
      </div>

      {tab === "email" ? <EmailForm onLogin={onLogin} /> : <PhoneForm onLogin={onLogin} />}

      <div className="divider"><span>or</span></div>

      <div className="oauth">
        <a className="button secondary" href={`${BACKEND_URL}/auth/github`}>Continue with GitHub</a>
        <a className="button secondary" href={`${BACKEND_URL}/auth/google`}>Continue with Google</a>
      </div>
    </section>
  );
}

// ---------- Email + password (POST /auth/signup, POST /auth/login) ----------

function EmailForm({ onLogin }: Props) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [login, setLogin] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      if (mode === "login") {
        const data = await api<{ token: string }>("/auth/login", "POST", { login, password });
        onLogin(data.token);
      } else {
        await api("/auth/signup", "POST", { username, email, password });
        setNotice("Account created. Open Mailpit (localhost:8025) to verify your email, then log in.");
        setMode("login");
        setLogin(email);
        setPassword("");
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="form">
      <h1>{mode === "login" ? "Log in" : "Create account"}</h1>

      {mode === "login" ? (
        <label>
          Username or email
          <input value={login} onChange={(e) => setLogin(e.target.value)} autoComplete="username" required />
        </label>
      ) : (
        <>
          <label>
            Username
            <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
          </label>
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </label>
        </>
      )}

      <label>
        Password
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
        />
      </label>

      {error && <p className="message error">{error}</p>}
      {notice && <p className="message notice">{notice}</p>}

      <button className="button primary" disabled={busy}>
        {busy ? "Please wait…" : mode === "login" ? "Log in" : "Sign up"}
      </button>

      <p className="switch">
        {mode === "login" ? "New here?" : "Already have an account?"}{" "}
        <button type="button" className="link" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(""); setNotice(""); }}>
          {mode === "login" ? "Create an account" : "Log in"}
        </button>
      </p>
    </form>
  );
}

// ---------- Mobile + OTP (POST /auth/otp/request, POST /auth/otp/verify) ----------

function PhoneForm({ onLogin }: Props) {
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function requestCode(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("/auth/otp/request", "POST", { phone });
      setStep("code");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await api<{ token: string }>("/auth/otp/verify", "POST", { phone, code });
      onLogin(data.token);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (step === "phone") {
    return (
      <form onSubmit={requestCode} className="form">
        <h1>Log in with phone</h1>
        <label>
          Mobile number
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+919876543210" autoComplete="tel" required />
        </label>
        {error && <p className="message error">{error}</p>}
        <button className="button primary" disabled={busy}>{busy ? "Sending…" : "Send code"}</button>
      </form>
    );
  }

  return (
    <form onSubmit={verifyCode} className="form">
      <h1>Enter the code</h1>
      <p className="hint">Sent to {phone}. It's printed in the API server's terminal.</p>
      <label>
        6-digit code
        <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={6} autoComplete="one-time-code" required />
      </label>
      {error && <p className="message error">{error}</p>}
      <button className="button primary" disabled={busy}>{busy ? "Checking…" : "Log in"}</button>
      <p className="switch">
        <button type="button" className="link" onClick={() => { setStep("phone"); setCode(""); setError(""); }}>
          Use a different number
        </button>
      </p>
    </form>
  );
}
