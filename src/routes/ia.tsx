import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { Sparkles, ArrowUp, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useForma } from "@/components/forma/context";
import { PageHeading } from "@/components/forma/widgets";
import { askCoach } from "@/lib/coach.functions";
import { createRecordId, starterExercises } from "@/lib/forma";

export const Route = createFileRoute("/ia")({
  validateSearch: z.object({ prompt: z.string().max(300).optional() }),
  head: () => ({
    meta: [
      { title: "FORMA — Seu IA Coach" },
      {
        name: "description",
        content:
          "Converse com um coach educativo que considera seu perfil, treino, alimentação e recuperação.",
      },
      { property: "og:title", content: "FORMA — Seu IA Coach" },
      { property: "og:description", content: "Orientação personalizada, direta e sem julgamento." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Coach,
});

function Coach() {
  const { prompt } = Route.useSearch();
  const { accessCode, messages, profile, meals, checkins, workouts, workoutSets, updateRecords } =
    useForma();
  const ask = useServerFn(askCoach);
  const [input, setInput] = useState(prompt ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState("");

  useEffect(() => setInput(prompt ?? ""), [prompt]);

  async function send(message: string) {
    if (!message.trim() || busy) return;
    if (!accessCode) {
      setError("Desbloqueie o aplicativo com o código antes de conversar com o coach.");
      return;
    }
    setBusy(true);
    setError("");
    setPending(message);
    try {
      const { text } = await ask({
        data: {
          accessCode,
          message,
          context: {
            profile,
            meals: meals.slice(0, 14),
            checkins: checkins.slice(0, 14),
            workouts: workouts.slice(0, 14),
            workoutSets: workoutSets.slice(-60),
            messages: messages.slice(-10).map(({ role, content }) => ({ role, content })),
            exerciseLibrary: starterExercises,
          },
        },
      });
      try {
        const now = new Date().toISOString();
        updateRecords({
          messages: [
            ...messages,
            { id: createRecordId("message"), role: "user", content: message, created_at: now },
            { id: createRecordId("message"), role: "assistant", content: text, created_at: now },
          ],
        });
      } catch (saveError) {
        setError(
          saveError instanceof Error
            ? `O coach respondeu, mas a conversa não foi salva: ${saveError.message}`
            : "O coach respondeu, mas não foi possível salvar a conversa.",
        );
        return;
      }
      setInput("");
      setPending("");
    } catch {
      setError(
        "Não foi possível conversar com o coach agora. Seu texto continua no campo; tente novamente.",
      );
      setPending("");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void send(input);
  }

  return (
    <div className="chat-layout">
      <PageHeading
        eyebrow="INTELIGÊNCIA COM EMPATIA"
        title="Seu coach. Sempre por perto."
        subtitle="Um plano que se adapta à sua vida — não o contrário."
      />
      {messages.length === 0 && (
        <>
          <div className="coach-welcome">
            <div className="coach-orb">
              <Sparkles size={32} />
            </div>
            <h2 className="text-2xl font-semibold mb-3">Oi, {profile.name || "vamos começar"}.</h2>
            <p className="subtle">Como posso te ajudar a evoluir hoje?</p>
          </div>
          <div className="chat-suggestions">
            {[
              "Estou sem energia, o que ajusto?",
              "Como bater minha meta de proteína?",
              "Estou com dor no ombro",
              "O que comer antes do treino?",
            ].map((suggestion) => (
              <Button
                key={suggestion}
                variant="secondary"
                onClick={() => {
                  setInput(suggestion);
                  void send(suggestion);
                }}
              >
                <Sparkles size={15} className="text-primary" />
                {suggestion}
              </Button>
            ))}
          </div>
        </>
      )}
      <div className="chat-messages" aria-live="polite">
        {messages.map((message) => (
          <div key={message.id} className={`chat-message ${message.role === "user" ? "user" : ""}`}>
            {message.role === "assistant" && (
              <p className="text-primary text-xs font-semibold mb-2 flex items-center gap-2">
                <Sparkles size={13} /> FORMA COACH
              </p>
            )}
            {message.content}
          </div>
        ))}
        {pending && <div className="chat-message user">{pending}</div>}
        {busy && <div className="chat-message text-muted-foreground">Seu coach está pensando…</div>}
      </div>
      {error && (
        <p className="text-primary text-xs mb-3" role="alert">
          {error}
        </p>
      )}
      <form className="chat-compose" onSubmit={submit}>
        <input
          aria-label="Mensagem para o coach"
          placeholder="Conte como você está…"
          value={input}
          maxLength={3000}
          onChange={(event) => setInput(event.target.value)}
        />
        <Button
          variant="coral"
          size="icon"
          className="rounded-xl"
          aria-label="Enviar mensagem"
          disabled={busy || !input.trim()}
          type="submit"
        >
          <ArrowUp size={21} />
        </Button>
      </form>
      <p className="subtle text-xs text-center mt-4 flex gap-2 justify-center items-center">
        <ShieldCheck size={13} /> Seu perfil e histórico são enviados ao serviço de IA para
        personalizar a orientação.
      </p>
    </div>
  );
}
