import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button.tsx";
import { api } from "@/lib/api/endpoints.ts";
import { loginSchema, signupSchema, type LoginValues, type SignupValues } from "./schemas.ts";
import { FormField } from "./FormField.tsx";

export function EmailForm({ onToken }: { onToken: (token: string) => void }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  return mode === "login"
    ? <LoginForm onToken={onToken} onSwitch={() => setMode("signup")} />
    : <SignupForm onDone={() => setMode("login")} onSwitch={() => setMode("login")} />;
}

function LoginForm({ onToken, onSwitch }: { onToken: (t: string) => void; onSwitch: () => void }) {
  const [error, setError] = useState("");
  const { register, handleSubmit, formState } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  const submit = handleSubmit(async (v) => {
    setError("");
    try {
      const { token } = await api.login(v.login, v.password);
      onToken(token);
    } catch (err) {
      setError((err as Error).message);
    }
  });

  return (
    <form onSubmit={submit} className="flex flex-col gap-3.5" noValidate>
      <FormField id="login" label="Username or email" autoComplete="username" error={formState.errors.login?.message} {...register("login")} />
      <FormField id="password" label="Password" type="password" autoComplete="current-password" error={formState.errors.password?.message} {...register("password")} />
      {error && <p className="rounded-md bg-down-dim px-3 py-2 text-xs text-down">{error}</p>}
      <Button variant="primary" size="lg" disabled={formState.isSubmitting}>
        {formState.isSubmitting ? "Logging in…" : "Log in"}
      </Button>
      <p className="text-center text-xs text-muted">
        New to YKtrade?{" "}
        <button type="button" onClick={onSwitch} className="cursor-pointer text-accent hover:underline">Create an account</button>
      </p>
    </form>
  );
}

function SignupForm({ onDone, onSwitch }: { onDone: () => void; onSwitch: () => void }) {
  const [error, setError] = useState("");
  const { register, handleSubmit, formState } = useForm<SignupValues>({ resolver: zodResolver(signupSchema) });

  const submit = handleSubmit(async (v) => {
    setError("");
    try {
      await api.signup(v.username, v.email, v.password);
      toast.success("Account created", { description: "Verify your email in Mailpit (localhost:8025), then log in." });
      onDone();
    } catch (err) {
      setError((err as Error).message);
    }
  });

  return (
    <form onSubmit={submit} className="flex flex-col gap-3.5" noValidate>
      <FormField id="username" label="Username" autoComplete="username" error={formState.errors.username?.message} {...register("username")} />
      <FormField id="email" label="Email" type="email" autoComplete="email" error={formState.errors.email?.message} {...register("email")} />
      <FormField id="new-password" label="Password" type="password" autoComplete="new-password" error={formState.errors.password?.message} {...register("password")} />
      {error && <p className="rounded-md bg-down-dim px-3 py-2 text-xs text-down">{error}</p>}
      <Button variant="primary" size="lg" disabled={formState.isSubmitting}>
        {formState.isSubmitting ? "Creating account…" : "Create account"}
      </Button>
      <p className="text-center text-xs text-muted">
        Already have an account?{" "}
        <button type="button" onClick={onSwitch} className="cursor-pointer text-accent hover:underline">Log in</button>
      </p>
    </form>
  );
}
