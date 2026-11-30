import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Clock, Check, ChevronRight, Zap, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { PageHeading, WorkoutCover } from "@/components/forma/widgets";
import { useForma } from "@/components/forma/context";
import { createRecordId, localDay, starterExercises, type Exercise } from "@/lib/forma";

export const Route = createFileRoute("/treino")({
  head: () => ({
    meta: [
      { title: "FORMA — Seu treino" },
      {
        name: "description",
        content: "Execute seu treino, registre séries e respeite seu ritmo com o FORMA.",
      },
      { property: "og:title", content: "FORMA — Seu treino" },
      { property: "og:description", content: "Seu treino de força, série por série." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Training,
});

function Training() {
  const { profile, workouts, workoutSets, updateRecords } = useForma();
  const [day, setDay] = useState(0);
  const [detail, setDetail] = useState<Exercise | null>(null);
  const [active, setActive] = useState(false);
  const [short, setShort] = useState(false);
  const [workoutId, setWorkoutId] = useState("");
  const [index, setIndex] = useState(0);
  const [setNumber, setSetNumber] = useState(1);
  const [weight, setWeight] = useState(12);
  const [reps, setReps] = useState(12);
  const [rpe, setRpe] = useState(7);
  const [rest, setRest] = useState(0);
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(false);

  const lower = day % 2 === 1;
  const exercises = starterExercises
    .filter((exercise) => exercise.split === (lower ? "lower" : "upper"))
    .slice(0, short ? 3 : 6);
  const current = exercises[index];

  const lastWeights = useMemo(() => {
    const orderedWorkouts = [...workouts].sort((a, b) => b.created_at.localeCompare(a.created_at));
    const workoutOrder = new Map(
      orderedWorkouts.map((workout, position) => [workout.id, position]),
    );
    const sortedSets = [...workoutSets].sort(
      (a, b) =>
        (workoutOrder.get(a.workout_id) ?? Infinity) -
          (workoutOrder.get(b.workout_id) ?? Infinity) || b.set_number - a.set_number,
    );
    const latest: Record<string, number> = {};
    for (const set of sortedSets) {
      if (latest[set.exercise] === undefined) latest[set.exercise] = set.weight;
    }
    return latest;
  }, [workouts, workoutSets]);

  useEffect(() => {
    if (rest <= 0) return;
    const timer = setTimeout(() => setRest((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [rest]);

  function start(quick = false) {
    if (profile.limitations) {
      toast("Respeite suas limitações. Evite exercícios dolorosos e consulte um profissional.");
    }
    setShort(quick);
    const id = createRecordId("workout");
    setWorkoutId(id);
    setIndex(0);
    setSetNumber(1);
    const first = exercises[0];
    if (first) {
      setWeight(lastWeights[first.name] ?? first.suggested_weight);
      setReps(first.reps);
    }
    setRest(0);
    setFinished(false);
    setActive(true);
  }

  function complete() {
    if (!current) return;
    setBusy(true);

    try {
      if ("vibrate" in navigator) navigator.vibrate(40);
      const completed = setNumber >= current.sets && index >= exercises.length - 1;
      const now = new Date().toISOString();
      const previousWorkout = workouts.find((workout) => workout.id === workoutId);
      const workout = {
        id: workoutId,
        day: localDay(),
        name: lower ? "Lower body" : "Upper body",
        completed,
        created_at: previousWorkout?.created_at ?? now,
      };

      updateRecords({
        workouts: previousWorkout
          ? workouts.map((item) => (item.id === workoutId ? workout : item))
          : [workout, ...workouts],
        workoutSets: [
          ...workoutSets,
          {
            id: createRecordId("set"),
            workout_id: workoutId,
            exercise: current.name,
            set_number: setNumber,
            reps,
            weight,
            rpe,
          },
        ],
      });

      if (setNumber >= current.sets) {
        if (index >= exercises.length - 1) {
          setFinished(true);
          toast.success("Treino concluído. Você fez por você!");
        } else {
          const next = exercises[index + 1];
          setIndex(index + 1);
          setSetNumber(1);
          if (next) {
            setWeight(lastWeights[next.name] ?? next.suggested_weight);
            setReps(next.reps);
          }
          setRest(60);
        }
      } else {
        setSetNumber((number) => number + 1);
        setRest(60);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível registrar a série.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="FORÇA QUE SE CONSTRÓI"
        title="Seu treino. Seu ritmo."
        subtitle={`${profile.workouts_per_week} dias por semana para construir uma nova versão.`}
      />
      <div className="day-tabs">
        {Array.from({ length: profile.workouts_per_week }, (_, index) => (
          <Button
            key={index}
            variant="secondary"
            className={day === index ? "selected" : ""}
            onClick={() => setDay(index)}
          >
            Dia {index + 1} · {index % 2 === 0 ? "Upper" : "Lower"}
          </Button>
        ))}
      </div>
      <div className="two-columns">
        <div>
          <WorkoutCover lower={lower} onStart={() => start()} />
          <Button
            variant="secondary"
            className="w-full rounded-2xl mt-4 h-12"
            onClick={() => start(true)}
            disabled={busy}
          >
            <Zap className="text-primary" /> Dia corrido? Treino de 20 min <ArrowRight />
          </Button>
          <Button variant="secondary" className="w-full rounded-2xl mt-3 h-12" asChild>
            <Link
              to="/ia"
              search={{
                prompt: `Revise meu treino de ${lower ? "pernas e glúteos" : "peito, costas e braços"} considerando meu histórico e minhas limitações. Sugira ajustes seguros.`,
              }}
            >
              <Sparkles className="text-primary" /> Ajustar com IA
            </Link>
          </Button>
          <p className="subtle text-xs mt-4">
            Plano inicial Upper/Lower. As cargas são referências: ajuste à sua capacidade, sem dor.
          </p>
          {workouts.some((workout) => workout.day === localDay() && workout.completed) && (
            <p className="text-success flex gap-2 items-center mt-4">
              <Check size={16} /> Você já concluiu um treino hoje.
            </p>
          )}
        </div>

        <div>
          <div className="section-heading mt-0">
            <h2>Exercícios do dia</h2>
            <span className="small-label">{exercises.length} exercícios</span>
          </div>
          <div className="exercise-list">
            {exercises.map((exercise, exerciseIndex) => (
              <div className="exercise-row" key={exercise.id}>
                <span className="exercise-index">{String(exerciseIndex + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{exercise.name}</h3>
                  <p>
                    {exercise.muscle} · {exercise.sets} × {exercise.reps} ·{" "}
                    {lastWeights[exercise.name] ?? exercise.suggested_weight} kg{" "}
                    <span className="subtle">
                      {lastWeights[exercise.name] === undefined
                        ? "· Carga inicial"
                        : "· Última carga"}
                    </span>
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="exercise-action"
                  aria-label={`Detalhes de ${exercise.name}`}
                  onClick={() => setDetail(exercise)}
                >
                  <ChevronRight size={18} />
                </Button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Dialog open={detail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent>
          <DialogTitle>{detail?.name}</DialogTitle>
          <DialogDescription>{detail?.muscle} · Técnica antes de carga</DialogDescription>
          {detail && <ExerciseAnimation exercise={detail} />}
          <p className="subtle">{detail?.tip}</p>
          <h3 className="font-semibold mt-4">Máquina ocupada?</h3>
          <p className="subtle flex items-center gap-2">
            <RefreshCw size={16} />
            {detail?.alternative}
          </p>
          <p className="subtle text-xs mt-4">
            Ilustração esquemática; interrompa se houver dor e peça orientação presencial.
          </p>
        </DialogContent>
      </Dialog>

      <Dialog open={active} onOpenChange={setActive}>
        <DialogContent>
          <DialogTitle>{finished ? "Você fez por você!" : "Treino em andamento"}</DialogTitle>
          <DialogDescription>
            {finished
              ? "Cada treino é um investimento na sua evolução."
              : `${lower ? "Lower" : "Upper"} body · ${short ? "20" : "45"} minutos`}
          </DialogDescription>
          {finished ? (
            <div className="execution-summary">
              <Check size={60} className="text-primary mx-auto" />
              <h3>Treino concluído.</h3>
              <p className="subtle">Sua constância é sua maior conquista.</p>
              <Button variant="coral" className="w-full mt-7" onClick={() => setActive(false)}>
                Continuar evoluindo
              </Button>
            </div>
          ) : current ? (
            <>
              <div className="execution-summary">
                <span className="eyebrow text-primary">
                  EXERCÍCIO {index + 1} DE {exercises.length}
                </span>
                <h3>{current.name}</h3>
                <p className="subtle">{current.tip}</p>
              </div>
              {rest > 0 ? (
                <>
                  <p className="subtle text-center flex justify-center gap-2">
                    <Clock size={16} /> Recupere o fôlego
                  </p>
                  <div className="rest-timer">0:{String(rest).padStart(2, "0")}</div>
                  <Button variant="secondary" onClick={() => setRest(0)}>
                    Pular descanso
                  </Button>
                </>
              ) : (
                <>
                  <p className="text-center text-primary">
                    Série {setNumber} de {current.sets}
                  </p>
                  <div className="form-pair">
                    <label className="subtle">
                      Carga (kg)
                      <input
                        aria-label="Carga em kg"
                        type="number"
                        min={0}
                        max={400}
                        step={0.5}
                        value={weight}
                        onChange={(event) => setWeight(Number(event.target.value))}
                      />
                    </label>
                    <label className="subtle">
                      Repetições
                      <input
                        aria-label="Repetições"
                        type="number"
                        min={1}
                        max={100}
                        value={reps}
                        onChange={(event) => setReps(Number(event.target.value))}
                      />
                    </label>
                  </div>
                  <label className="subtle mt-3">
                    Esforço percebido: {rpe}/10
                    <input
                      aria-label="Esforço percebido"
                      type="range"
                      min={1}
                      max={10}
                      value={rpe}
                      onChange={(event) => setRpe(Number(event.target.value))}
                    />
                  </label>
                  <Button
                    variant="coral"
                    disabled={busy || reps < 1 || reps > 100 || weight < 0 || weight > 400}
                    onClick={complete}
                  >
                    <Check />
                    {busy ? "Salvando…" : "Concluir série"}
                  </Button>
                </>
              )}
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function ExerciseAnimation({ exercise }: { exercise: Exercise }) {
  const movement =
    exercise.split === "lower"
      ? "lower"
      : /supino|desenvolvimento|tríceps/i.test(exercise.name)
        ? "push"
        : "pull";
  return (
    <div
      className={`exercise-animation ${movement}`}
      role="img"
      aria-label={`Animação esquemática de ${exercise.name}`}
    >
      <svg viewBox="0 0 160 120" aria-hidden="true">
        <circle className="demo-head" cx="80" cy="21" r="9" />
        <path className="demo-body" d="M80 31v36" />
        <path className="demo-arm demo-arm-left" d="M79 40 56 52 43 43" />
        <path className="demo-arm demo-arm-right" d="M81 40 104 52 117 43" />
        <path className="demo-leg demo-leg-left" d="M79 66 64 91 56 108" />
        <path className="demo-leg demo-leg-right" d="M81 66 96 91 104 108" />
        <path className="demo-load" d="M34 40h92m-86-8v16m80-16v16" />
        <path className="demo-ground" d="M30 110h100" />
      </svg>
      <span>Movimento ilustrativo</span>
    </div>
  );
}
