import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button.tsx";
import { api } from "@/lib/api/endpoints.ts";
import { codeSchema, phoneSchema } from "./schemas.ts";
import { FormField } from "./FormField.tsx";

export function PhoneForm({ onToken }: { onToken: (token: string) => void }) {
  const [phone, setPhone] = useState<string | null>(null);
  return phone === null
    ? <RequestCode onSent={setPhone} />
    : <VerifyCode phone={phone} onToken={onToken} onBack={() => setPhone(null)} />;
}

function RequestCode({ onSent }: { onSent: (phone: string) => void }) {
  const [error, setError] = useState("");
  const { register, handleSubmit, formState } = useForm<{ phone: string }>({ resolver: zodResolver(phoneSchema) });

  const submit = handleSubmit(async ({ phone }) => {
    setError("");
    try {
      await api.requestOtp(phone);
      toast.success("Code sent", { description: "Demo SMS: the code is printed in the API server's terminal." });
      onSent(phone);
    } catch (err) {
      setError((err as Error).message);
    }
  });

  return (
    <form onSubmit={submit} className="flex flex-col gap-3.5" noValidate>
      <FormField id="phone" label="Mobile number" placeholder="+919876543210" autoComplete="tel" error={formState.errors.phone?.message} {...register("phone")} />
      {error && <p className="rounded-md bg-down-dim px-3 py-2 text-xs text-down">{error}</p>}
      <Button variant="primary" size="lg" disabled={formState.isSubmitting}>
        {formState.isSubmitting ? "Sending…" : "Send code"}
      </Button>
    </form>
  );
}

function VerifyCode({ phone, onToken, onBack }: { phone: string; onToken: (t: string) => void; onBack: () => void }) {
  const [error, setError] = useState("");
  const { register, handleSubmit, formState } = useForm<{ code: string }>({ resolver: zodResolver(codeSchema) });

  const submit = handleSubmit(async ({ code }) => {
    setError("");
    try {
      const { token } = await api.verifyOtp(phone, code);
      onToken(token);
    } catch (err) {
      setError((err as Error).message);
    }
  });

  return (
    <form onSubmit={submit} className="flex flex-col gap-3.5" noValidate>
      <p className="text-xs text-muted">Code sent to <span className="num text-fg">{phone}</span>. It expires in 5 minutes.</p>
      <FormField id="code" label="6-digit code" inputMode="numeric" maxLength={6} autoComplete="one-time-code" className="num h-9 tracking-[0.3em]" error={formState.errors.code?.message} {...register("code")} />
      {error && <p className="rounded-md bg-down-dim px-3 py-2 text-xs text-down">{error}</p>}
      <Button variant="primary" size="lg" disabled={formState.isSubmitting}>
        {formState.isSubmitting ? "Checking…" : "Verify and log in"}
      </Button>
      <button type="button" onClick={onBack} className="cursor-pointer text-xs text-muted hover:text-fg">Use a different number</button>
    </form>
  );
}
