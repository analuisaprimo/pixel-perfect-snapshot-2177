import { useState, type FormEvent } from "react";
import { ArrowRight, Sparkles, Heart, Check } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useForma } from "./context";
import { createRecordId, localDay, readiness, type Profile } from "@/lib/forma";

type NumericProfileField =
  "age" | "height" | "weight" | "target_weight" | "workouts_per_week" | "meals_per_day";

export function AppModals() {
  const { modal, setModal } = useForma();
  return (
    <Dialog
      open={modal !== null}
      onOpenChange={(open) => {
        if (!open) setModal(null);
      }}
    >
      <DialogContent>
        <DialogTitle>
          {modal === "profile"
            ? "Seu plano, do seu jeito"
            : modal === "checkin"
              ? "Como você está hoje?"
              : "Registrar refeição"}
        </DialogTitle>
        <DialogDescription>
          {modal === "profile"
            ? "Vamos conhecer seu ponto de partida."
            : modal === "checkin"
              ? "10 segundos para cuidar de você."
              : "Cada refeição faz parte da sua evolução."}
        </DialogDescription>
        {modal === "profile" ? (
          <ProfileForm />
        ) : modal === "checkin" ? (
          <CheckinForm />
        ) : modal === "meal" ? (
          <MealForm />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ProfileForm() {
  const { profile, updateRecords, setModal } = useForma();
  const [draft, setDraft] = useState<Profile>(profile);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);

  function field<K extends keyof Profile>(key: K, value: Profile[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (step < 2) {
      setStep(step + 1);
      return;
    }

    setBusy(true);
    try {
      updateRecords({ profile: { ...draft, onboarded: true } });
      setModal(null);
      toast.success("Seu ponto de partida foi salvo. Vamos evoluir!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar seu perfil.");
    } finally {
      setBusy(false);
    }
  }

  const num = (key: NumericProfileField, label: string, min: number, max: number) => (
    <label>
      {label}
      <input
        type="number"
        value={String(draft[key])}
        onChange={(event) => field(key, Number(event.target.value))}
        min={min}
        max={max}
        step={key === "weight" || key === "target_weight" ? ".1" : "1"}
        required
      />
    </label>
  );

  return (
    <form className="modal-form" onSubmit={(event) => void save(event)}>
      <div className="onboard-progress">
        <div style={{ width: `${((step + 1) / 3) * 100}%` }} />
      </div>
      {step === 0 ? (
        <>
          <label>
            Como podemos te chamar?
            <input
              value={draft.name}
              onChange={(event) => field("name", event.target.value)}
              placeholder="Seu nome"
              required
              maxLength={60}
            />
          </label>
          <div className="form-pair">
            {num("age", "Idade (18+)", 18, 100)}
            <label>
              Sexo biológico
              <select
                value={draft.sex}
                onChange={(event) =>
                  field("sex", event.target.value === "male" ? "male" : "female")
                }
              >
                <option value="female">Feminino</option>
                <option value="male">Masculino</option>
              </select>
            </label>
          </div>
          <div className="form-pair">
            {num("height", "Altura (cm)", 120, 230)}
            {num("weight", "Peso atual (kg)", 35, 250)}
          </div>
          <div className="form-pair">
            {num("target_weight", "Meta de peso (kg)", 35, 250)}
            <label>
              Gordura corporal % (opcional)
              <input
                type="number"
                min={3}
                max={65}
                value={draft.body_fat ?? ""}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    body_fat: event.target.value ? Number(event.target.value) : null,
                  }))
                }
              />
            </label>
          </div>
        </>
      ) : step === 1 ? (
        <>
          <label>
            Experiência
            <select
              value={draft.experience}
              onChange={(event) => field("experience", event.target.value)}
            >
              {["Iniciante", "Intermediário", "Avançado"].map((experience) => (
                <option key={experience}>{experience}</option>
              ))}
            </select>
          </label>
          <label>
            Lesões ou limitações
            <input
              value={draft.limitations}
              onChange={(event) => field("limitations", event.target.value)}
              placeholder="Ex.: dor no ombro, ou nenhuma"
            />
          </label>
          <label>
            Equipamentos disponíveis
            <input
              value={draft.equipment}
              onChange={(event) => field("equipment", event.target.value)}
            />
          </label>
          <div className="form-pair">
            {num("workouts_per_week", "Treinos por semana", 1, 7)}
            {num("meals_per_day", "Refeições por dia", 1, 6)}
          </div>
          <div className="form-pair">
            <label>
              Horário de treino
              <input
                type="time"
                value={draft.training_time}
                onChange={(event) => field("training_time", event.target.value)}
              />
            </label>
            <label>
              Horários das refeições
              <input
                value={draft.meal_times}
                onChange={(event) => field("meal_times", event.target.value)}
              />
            </label>
          </div>
        </>
      ) : (
        <div className="text-center py-5">
          <Sparkles className="mx-auto text-primary" size={32} />
          <h2 className="text-2xl font-bold my-5">Imagine 100 dias seguidos.</h2>
          <svg viewBox="0 0 320 130" className="growth-chart" aria-hidden="true">
            <path d="M10 120 C100 120 170 115 210 80 S270 50 310 10" />
          </svg>
          <p className="subtle">
            O efeito composto é real.
            <br />
            Não precisa ser perfeito. Precisa ser possível.
          </p>
          <p className="text-primary text-sm mt-5">
            {draft.workouts_per_week} treinos · {draft.meals_per_day} refeições · uma nova versão
          </p>
        </div>
      )}
      <div className="flex gap-3">
        {step > 0 && (
          <Button variant="secondary" type="button" onClick={() => setStep(step - 1)}>
            Voltar
          </Button>
        )}
        <Button variant="coral" className="flex-1" disabled={busy} type="submit">
          {busy ? "Salvando…" : step < 2 ? "Continuar" : "Começar minha evolução"}
          <ArrowRight />
        </Button>
      </div>
    </form>
  );
}

function CheckinForm() {
  const { checkins, updateRecords, setModal } = useForma();
  const existing = checkins.find((checkin) => checkin.day === localDay());
  const [sleep, setSleep] = useState(existing?.sleep ?? 7);
  const [energy, setEnergy] = useState(existing?.energy ?? 7);
  const [soreness, setSoreness] = useState(existing?.soreness ?? 3);
  const [busy, setBusy] = useState(false);

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    const row = {
      id: existing?.id ?? createRecordId("checkin"),
      day: localDay(),
      sleep,
      energy,
      soreness,
      water: existing?.water ?? 0,
    };
    try {
      updateRecords({
        checkins: [row, ...checkins.filter((checkin) => checkin.day !== localDay())],
      });
      setModal(null);
      toast.success("Check-in feito. Mais um passo por você!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar o check-in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="modal-form" onSubmit={(event) => void save(event)}>
      <Heart size={30} className="mx-auto text-primary my-3" />
      {[
        { label: "Horas de sono", value: sleep, set: setSleep, min: 0, max: 12, step: 0.5 },
        { label: "Energia", value: energy, set: setEnergy, min: 1, max: 10, step: 1 },
        {
          label: "Dor muscular (10 = intensa)",
          value: soreness,
          set: setSoreness,
          min: 0,
          max: 10,
          step: 1,
        },
      ].map((item) => (
        <label key={item.label}>
          <span className="flex justify-between">
            {item.label}
            <strong className="text-foreground">{item.value}</strong>
          </span>
          <input
            type="range"
            aria-label={item.label}
            min={item.min}
            max={item.max}
            step={item.step}
            value={item.value}
            onChange={(event) => item.set(Number(event.target.value))}
          />
        </label>
      ))}
      <p className="text-center text-primary">
        Prontidão estimada: {readiness(sleep, energy, soreness)}%
      </p>
      <Button variant="coral" type="submit" disabled={busy}>
        <Check />
        {busy ? "Salvando…" : "Concluir check-in"}
      </Button>
    </form>
  );
}

function MealForm() {
  const { meals, updateRecords, setModal } = useForma();
  const [name, setName] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    const row = {
      id: createRecordId("meal"),
      day: localDay(),
      name,
      calories: Number(calories),
      protein: Number(protein),
      carbs: Number(carbs),
      fat: Number(fat),
      created_at: new Date().toISOString(),
    };
    try {
      updateRecords({ meals: [row, ...meals] });
      setModal(null);
      toast.success("Refeição registrada!");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Não foi possível registrar a refeição.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="modal-form" onSubmit={(event) => void save(event)}>
      <label>
        O que você comeu?
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Ex.: arroz, feijão e frango"
          required
          maxLength={120}
        />
      </label>
      <div className="form-pair">
        <label>
          Calorias (kcal)
          <input
            type="number"
            min={1}
            max={5000}
            value={calories}
            onChange={(event) => setCalories(event.target.value)}
            required
          />
        </label>
        <label>
          Proteína (g)
          <input
            type="number"
            min={0}
            max={500}
            value={protein}
            onChange={(event) => setProtein(event.target.value)}
            required
          />
        </label>
      </div>
      <div className="form-pair">
        <label>
          Carboidratos (g)
          <input
            type="number"
            min={0}
            max={1000}
            value={carbs}
            onChange={(event) => setCarbs(event.target.value)}
          />
        </label>
        <label>
          Gorduras (g)
          <input
            type="number"
            min={0}
            max={500}
            value={fat}
            onChange={(event) => setFat(event.target.value)}
          />
        </label>
      </div>
      <p className="subtle text-xs">
        Use os valores do rótulo ou da tabela nutricional do alimento.
      </p>
      <Button variant="coral" disabled={busy} type="submit">
        {busy ? "Salvando…" : "Salvar refeição"}
        <Check />
      </Button>
    </form>
  );
}
