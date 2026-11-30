import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Utensils, Check, Trash2, ShoppingBasket, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useForma } from "@/components/forma/context";
import { PageHeading, NutritionCard } from "@/components/forma/widgets";
import { createRecordId, localDay, type Meal } from "@/lib/forma";

export const Route = createFileRoute("/nutricao")({
  head: () => ({
    meta: [
      { title: "FORMA — Alimentação que fortalece" },
      {
        name: "description",
        content: "Registre refeições e acompanhe calorias e proteína com o FORMA.",
      },
      { property: "og:title", content: "FORMA — Alimentação que fortalece" },
      { property: "og:description", content: "Comida de verdade para sua recomposição corporal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Nutrition,
});

const suggestions = [
  {
    name: "Frango, arroz e feijão",
    detail: "150 g de frango · 150 g de arroz · 100 g de feijão · salada",
    calories: 620,
    protein: 55,
    carbs: 72,
    fat: 12,
    time: "12:00",
    icon: "🥗",
  },
  {
    name: "Omelete & batata-doce",
    detail: "3 ovos · 200 g de batata-doce · legumes · iogurte natural",
    calories: 590,
    protein: 36,
    carbs: 63,
    fat: 22,
    time: "20:00",
    icon: "🍳",
  },
];

function Nutrition() {
  const { profile, meals, updateRecords, setModal } = useForma();
  const [shopping, setShopping] = useState(false);
  const [saving, setSaving] = useState(false);
  const todayMeals = meals.filter((meal) => meal.day === localDay());

  function add(meal: (typeof suggestions)[number]) {
    setSaving(true);
    const row: Meal = {
      id: createRecordId("meal"),
      day: localDay(),
      name: meal.name,
      calories: meal.calories,
      protein: meal.protein,
      carbs: meal.carbs,
      fat: meal.fat,
      created_at: new Date().toISOString(),
    };
    try {
      updateRecords({ meals: [row, ...meals] });
      toast.success("Refeição registrada!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  function remove(meal: Meal) {
    try {
      updateRecords({ meals: meals.filter((item) => item.id !== meal.id) });
      toast.success("Registro removido.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível remover.");
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="COMIDA DE VERDADE"
        title="Nutrir. Fortalecer. Evoluir."
        subtitle={`${profile.meals_per_day} refeições por dia. Equilíbrio em cada escolha.`}
      />
      <div className="two-columns">
        <NutritionCard />
        <section className="panel">
          <div className="panel-header">
            <h2>
              <Utensils size={17} className="text-primary" /> Suas refeições de hoje
            </h2>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Adicionar refeição"
              onClick={() => setModal("meal")}
            >
              <Plus size={18} />
            </Button>
          </div>
          {todayMeals.length === 0 ? (
            <p className="subtle py-5">Nenhuma refeição registrada ainda.</p>
          ) : (
            todayMeals.map((meal) => (
              <div className="logged-meal" key={meal.id}>
                <div>
                  <h3 className="text-sm">{meal.name}</h3>
                  <p className="small-label mt-2">
                    {meal.calories} kcal · {meal.protein} g de proteína
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remover ${meal.name}`}
                  onClick={() => remove(meal)}
                >
                  <Trash2 size={15} />
                </Button>
              </div>
            ))
          )}
          <Button variant="coral" className="w-full mt-5" onClick={() => setModal("meal")}>
            <Plus />
            Registrar refeição
          </Button>
        </section>
      </div>

      <div className="section-heading">
        <h2>Simples, saciante e brasileiro.</h2>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" asChild>
            <Link
              to="/ia"
              search={{
                prompt:
                  "Sugira refeições para hoje com base nas minhas metas, preferências e no que já registrei.",
              }}
            >
              <Sparkles size={15} className="text-primary" /> IA
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Ver lista de ingredientes"
            onClick={() => setShopping(true)}
          >
            <ShoppingBasket size={19} />
          </Button>
        </div>
      </div>

      <div className="two-columns">
        {suggestions.map((meal) => (
          <section className="panel meal-panel" key={meal.name}>
            <div className="flex justify-between">
              <span className="meal-time">
                {meal.time} · {meal.time === "12:00" ? "ALMOÇO" : "JANTAR"}
              </span>
              <span className="food-icon">{meal.icon}</span>
            </div>
            <h3>{meal.name}</h3>
            <p className="subtle">{meal.detail}</p>
            <div className="meal-macros">
              <span>{meal.calories} kcal</span>
              <span>{meal.protein} g proteína</span>
            </div>
            <Button
              variant="secondary"
              className="w-full rounded-xl"
              disabled={saving}
              onClick={() => add(meal)}
            >
              <Check />
              Comi esta refeição
            </Button>
          </section>
        ))}
      </div>
      <p className="subtle mt-5 text-xs">
        Sugestões avulsas, não um cardápio diário completo. Valores aproximados; ajuste porções às
        metas e à orientação profissional.
      </p>

      <Dialog open={shopping} onOpenChange={setShopping}>
        <DialogContent>
          <DialogTitle>Lista de ingredientes</DialogTitle>
          <DialogDescription>Para uma porção de cada sugestão.</DialogDescription>
          {[
            "Peito de frango · 150 g",
            "Arroz · 150 g cozido",
            "Feijão · 100 g cozido",
            "Ovos · 3 unidades",
            "Batata-doce · 200 g",
            "Iogurte natural · 1 pote",
            "Salada e legumes · 2 porções",
          ].map((item) => (
            <label key={item} className="flex gap-3 items-center text-sm py-2">
              <input className="w-4 accent-primary" type="checkbox" />
              {item}
            </label>
          ))}
        </DialogContent>
      </Dialog>
    </>
  );
}
