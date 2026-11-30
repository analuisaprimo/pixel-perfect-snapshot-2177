import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowUpRight,
  Moon,
  Droplets,
  Footprints,
  Plus,
  Sparkles,
  CalendarDays,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useForma } from "@/components/forma/context";
import { Ring, WorkoutCover, NutritionCard, StreakCard } from "@/components/forma/widgets";
import { localDay, readiness } from "@/lib/forma";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FORMA — Hoje, um passo por você" },
      {
        name: "description",
        content:
          "Seu treino, alimentação e prontidão em um só lugar. Construa sua evolução com o FORMA.",
      },
      { property: "og:title", content: "FORMA — Hoje, um passo por você" },
      {
        property: "og:description",
        content: "Seu treino, alimentação e prontidão em um só lugar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Today,
});

function Today() {
  const { profile, checkins, setModal, updateRecords } = useForma();
  const checkin = checkins.find((item) => item.day === localDay());
  const score = checkin ? readiness(checkin.sleep, checkin.energy, checkin.soreness) : 0;
  const water = checkin?.water ?? 0;

  function addWater() {
    if (!checkin) {
      setModal("checkin");
      return;
    }

    const next = Math.min(water + 250, 4000);
    try {
      updateRecords({
        checkins: checkins.map((item) =>
          item.id === checkin.id ? { ...item, water: next } : item,
        ),
      });
      toast.success("+250 ml. Seu corpo agradece!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar a água.");
    }
  }

  return (
    <>
      <div className="greeting">
        <div>
          <p className="eyebrow">CADA DIA É UM NOVO COMEÇO</p>
          <h1>
            Vamos nessa, {profile.name || "você"}
            <span>.</span>
          </h1>
          <p className="subtle">Pequenas ações. Grandes transformações.</p>
        </div>
        <div className="date-pill">
          <CalendarDays size={14} />
          <span>Hoje</span>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-column">
          <section className="panel ready-panel">
            <div className="panel-header">
              <h2>
                <Activity size={16} className="text-primary" /> Prontidão de hoje
              </h2>
              <span className="small-label">Seu corpo fala.</span>
            </div>
            <div className="readiness-body">
              <Ring value={score} label={checkin ? `${score}%` : "—"} caption="PRONTIDÃO" />
              <div className="readiness-copy">
                <div className="ready-state">
                  <span className="h-1.5 w-1.5 bg-success rounded-full" />
                  {checkin
                    ? score >= 75
                      ? "Pronta para evoluir"
                      : score >= 50
                        ? "Respeite seu ritmo"
                        : "Priorize a recuperação"
                    : "Vamos ouvir seu corpo"}
                </div>
                <h3>
                  {checkin
                    ? score >= 75
                      ? "Hoje é um bom dia\npara ir além."
                      : "Um passo de cada vez."
                    : "Como você está hoje?"}
                </h3>
                <p className="subtle">
                  {checkin ? (
                    <>
                      <Moon size={12} className="inline mr-1" />
                      {checkin.sleep}h de sono · Energia {checkin.energy}/10
                    </>
                  ) : (
                    "Sono, energia e recuperação."
                  )}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              className="checkin-link p-0 h-auto"
              onClick={() => setModal("checkin")}
            >
              {checkin ? (
                <>
                  <Check size={13} /> Check-in concluído
                </>
              ) : (
                "Fazer check-in de 10 segundos"
              )}
              <ArrowUpRight size={13} />
            </Button>
          </section>
          <WorkoutCover />
          <StreakCard />
        </div>

        <div className="dashboard-column">
          <NutritionCard />
          <div className="mini-grid">
            <section className="panel mini-panel">
              <div className="flex justify-between items-center">
                <h2>
                  <Droplets size={16} className="text-water" /> Hidratação
                </h2>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Adicionar 250 ml de água"
                  className="text-water h-6 w-6"
                  onClick={addWater}
                >
                  <Plus size={15} />
                </Button>
              </div>
              <div className="mini-value">
                {(water / 1000).toLocaleString("pt-BR")} <span>/ 2,5 L</span>
              </div>
              <div className="water-ticks">
                {Array.from({ length: 10 }, (_, index) => (
                  <i key={index} className={water > index * 250 ? "filled" : ""} />
                ))}
              </div>
              <p className="small-label mt-3">Um gole de cada vez.</p>
            </section>

            <section className="panel mini-panel">
              <h2>
                <Footprints size={16} className="text-primary" /> Movimento
              </h2>
              <div className="mini-value">
                — <span>passos</span>
              </div>
              <div className="step-bars" aria-hidden="true">
                {[20, 35, 28, 55, 42, 68, 55, 83, 70, 100, 79, 91].map((height, index) => (
                  <i key={index} style={{ height: `${height}%` }} />
                ))}
              </div>
              <p className="small-label mt-3">Meta de passos não configurada</p>
            </section>
          </div>

          <section className="panel insight-panel">
            <div className="insight-icon">
              <Sparkles size={20} />
            </div>
            <div>
              <h3>Seu coach está com você.</h3>
              <p>
                Consistência vale mais que perfeição. Ajuste seu plano ao seu dia, não o contrário.
              </p>
              <Button variant="ghost" className="text-primary p-0 h-auto text-xs mt-3" asChild>
                <Link to="/ia">
                  Conversar com a IA <ArrowUpRight size={13} />
                </Link>
              </Button>
            </div>
          </section>

          <div className="px-2 pt-2">
            <p className="eyebrow text-primary mb-2">O SEU MELHOR INVESTIMENTO É VOCÊ.</p>
            <p className="subtle text-xs">Não se compare com ontem. Construa o amanhã.</p>
          </div>
        </div>
      </div>
    </>
  );
}
