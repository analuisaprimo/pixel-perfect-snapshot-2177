import { useState, type FormEvent } from "react";
import { LockKeyhole, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useForma } from "./context";
import { verifyAccessCode } from "@/lib/access.functions";

export function LockScreen() {
  const { unlock } = useForma();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submitCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      const { ok } = await verifyAccessCode({ data: { code } });
      if (!ok) {
        setError("Código incorreto. Tente novamente.");
        return;
      }
      unlock(code);
    } catch {
      setError("Não foi possível verificar o código. Verifique a conexão e tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="lock-screen">
      <div className="lock-card">
        <img src="/app-icon.svg" alt="" width="76" height="76" className="lock-app-icon" />
        <p className="eyebrow">SEU ESPAÇO DE EVOLUÇÃO</p>
        <h1>Bem-vinda ao FORMA.</h1>
        <p className="subtle">Digite o código de acesso para continuar sua jornada.</p>

        <form className="lock-actions" onSubmit={(event) => void submitCode(event)}>
          <label htmlFor="forma-access-code">Código de acesso</label>
          <input
            id="forma-access-code"
            className="otp-entry"
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            pattern="[0-9]{6}"
            minLength={6}
            maxLength={6}
            value={code}
            onChange={(event) => {
              setCode(event.target.value.replace(/\D/g, ""));
              setError("");
            }}
            aria-describedby={error ? "forma-lock-error" : undefined}
            required
          />
          {error && (
            <p className="lock-inline-error" id="forma-lock-error" role="alert">
              {error}
            </p>
          )}
          <Button variant="coral" type="submit" disabled={busy || code.length !== 6}>
            <LockKeyhole /> {busy ? "Verificando…" : "Desbloquear"}
          </Button>
        </form>

        <p className="lock-disclaimer">
          <Sparkles size={13} /> Seus dados ficam neste navegador, sem sincronização. O código não
          os criptografa.
        </p>
      </div>
    </main>
  );
}
