import { useState, type FormEvent } from "react";
import { Fingerprint, LockKeyhole, ShieldAlert, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useForma } from "./provider";
import { verifyAccessCode } from "@/lib/access.functions";

const PASSKEY_STORAGE_KEY = "forma.device-passkey";

function storedCredentialId(): Uint8Array<ArrayBuffer> | null {
  const encoded = localStorage.getItem(PASSKEY_STORAGE_KEY);
  if (!encoded || !/^(?:[0-9a-f]{2})+$/i.test(encoded)) return null;
  const bytes = new Uint8Array(new ArrayBuffer(encoded.length / 2));
  encoded.match(/.{2}/g)?.forEach((byte, index) => {
    bytes[index] = Number.parseInt(byte, 16);
  });
  return bytes;
}

function supportsPlatformPasskeys() {
  return window.isSecureContext && "PublicKeyCredential" in window && "credentials" in navigator;
}

function credentialBytes(credential: PublicKeyCredential) {
  return Array.from(new Uint8Array(credential.rawId), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export function LockScreen() {
  const { authError, unlock, retryAuth } = useForma();
  const [code, setCode] = useState("");
  const [acceptedCode, setAcceptedCode] = useState(false);
  const [hasPasskey, setHasPasskey] = useState(
    () => typeof window !== "undefined" && Boolean(storedCredentialId()),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function createPasskey() {
    if (!supportsPlatformPasskeys()) {
      setError(
        "Este navegador não oferece biometria por passkey. Você ainda pode entrar com o código.",
      );
      return;
    }

    setBusy(true);
    setError("");
    try {
      const credential = await navigator.credentials.create({
        publicKey: {
          challenge: crypto.getRandomValues(new Uint8Array(new ArrayBuffer(32))),
          rp: { name: "FORMA", id: location.hostname },
          user: {
            id: crypto.getRandomValues(new Uint8Array(new ArrayBuffer(16))),
            name: "forma-device",
            displayName: "Aparelho FORMA",
          },
          pubKeyCredParams: [
            { type: "public-key", alg: -7 },
            { type: "public-key", alg: -257 },
          ],
          authenticatorSelection: {
            authenticatorAttachment: "platform",
            residentKey: "preferred",
            userVerification: "required",
          },
          timeout: 60_000,
          attestation: "none",
        },
      });
      if (!(credential instanceof PublicKeyCredential))
        throw new Error("O aparelho não criou uma passkey.");
      localStorage.setItem(PASSKEY_STORAGE_KEY, credentialBytes(credential));
      setHasPasskey(true);
      unlock();
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === "NotAllowedError") {
        setError("A biometria foi cancelada. Tente novamente ou continue com o código.");
      } else {
        setError(
          cause instanceof Error ? cause.message : "Não foi possível configurar a biometria.",
        );
      }
    } finally {
      setBusy(false);
    }
  }

  async function authenticatePasskey() {
    const id = storedCredentialId();
    if (!id || !supportsPlatformPasskeys()) {
      setError(
        "Não há uma passkey disponível neste aparelho. Entre com o código para configurá-la.",
      );
      return;
    }

    setBusy(true);
    setError("");
    try {
      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge: crypto.getRandomValues(new Uint8Array(new ArrayBuffer(32))),
          rpId: location.hostname,
          allowCredentials: [{ type: "public-key", id }],
          userVerification: "required",
          timeout: 60_000,
        },
      });
      if (!(assertion instanceof PublicKeyCredential))
        throw new Error("A biometria não foi confirmada.");
      unlock();
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === "NotAllowedError") {
        setError("A biometria foi cancelada. Tente novamente ou use o código.");
      } else {
        setError(
          cause instanceof Error ? cause.message : "Não foi possível verificar a biometria.",
        );
      }
    } finally {
      setBusy(false);
    }
  }

  async function submitCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    let ok = false;
    try {
      ok = (await verifyAccessCode({ data: { code } })).ok;
    } catch {
      setError("Não foi possível verificar o código. Tente novamente.");
      setBusy(false);
      return;
    }
    setBusy(false);
    if (!ok) {
      setError("Código incorreto. Tente novamente.");
      return;
    }
    setError("");
    if (!hasPasskey && supportsPlatformPasskeys()) {
      setAcceptedCode(true);
    } else {
      unlock();
    }
  }

  return (
    <main className="lock-screen">
      <div className="lock-card">
        <img src="/app-icon.svg" alt="" width="76" height="76" className="lock-app-icon" />
        <p className="eyebrow">SEU ESPAÇO DE EVOLUÇÃO</p>
        <h1>Bem-vinda ao FORMA.</h1>
        <p className="subtle">Desbloqueie para continuar sua jornada.</p>

        {authError ? (
          <div className="lock-error" role="alert">
            <ShieldAlert size={18} />
            <div>
              <p>{authError}</p>
              <Button variant="secondary" className="mt-3" onClick={retryAuth}>
                Tentar conexão novamente
              </Button>
            </div>
          </div>
        ) : acceptedCode ? (
          <div className="lock-actions">
            <p className="subtle">
              Código confirmado. Quer configurar Face ID/biometria para os próximos acessos?
            </p>
            <Button variant="coral" onClick={() => void createPasskey()} disabled={busy}>
              <Fingerprint /> {busy ? "Configurando…" : "Configurar biometria"}
            </Button>
            <Button variant="ghost" onClick={unlock}>
              Continuar só com o código
            </Button>
            {error && (
              <p className="lock-inline-error" role="alert">
                {error}
              </p>
            )}
          </div>
        ) : (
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
              <LockKeyhole /> Desbloquear
            </Button>
            {hasPasskey && supportsPlatformPasskeys() && (
              <Button
                variant="secondary"
                type="button"
                onClick={() => void authenticatePasskey()}
                disabled={busy}
              >
                <Fingerprint /> {busy ? "Verificando…" : "Usar Face ID/biometria"}
              </Button>
            )}
          </form>
        )}

        <p className="lock-disclaimer">
          <Sparkles size={13} /> Código e biometria são um bloqueio local da interface. A biometria
          usa o autenticador deste aparelho quando disponível.
        </p>
      </div>
    </main>
  );
}
