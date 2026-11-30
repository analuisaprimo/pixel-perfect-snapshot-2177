import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { isValidAccessCode } from "./access.server";
import {
  checkinSchema,
  coachMessageSchema,
  exerciseSchema,
  mealSchema,
  profileSchema,
  safetyPrompt,
  workoutSchema,
  workoutSetSchema,
} from "./forma";

const coachContextSchema = z.object({
  profile: profileSchema,
  meals: z.array(mealSchema.pick({ day: true, name: true, calories: true, protein: true })).max(14),
  checkins: z
    .array(checkinSchema.pick({ day: true, sleep: true, energy: true, soreness: true }))
    .max(14),
  workouts: z
    .array(workoutSchema.pick({ id: true, day: true, name: true, completed: true }))
    .max(14),
  workoutSets: z
    .array(
      workoutSetSchema.pick({
        workout_id: true,
        exercise: true,
        set_number: true,
        reps: true,
        weight: true,
        rpe: true,
      }),
    )
    .max(60),
  messages: z.array(coachMessageSchema.pick({ role: true, content: true })).max(10),
  exerciseLibrary: z.array(exerciseSchema).max(20),
});

export const askCoach = createServerFn({ method: "POST" })
  .validator((input: unknown) =>
    z
      .object({
        accessCode: z.string().regex(/^\d{6}$/),
        message: z.string().trim().min(1).max(3000),
        context: coachContextSchema,
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    if (!isValidAccessCode(data.accessCode)) {
      throw new Error("Código de acesso inválido.");
    }

    const { generateMessage } = await import("@lovable.dev/ai-gateway");
    const messages = data.context.messages.map((message) => ({
      role: message.role,
      content: message.content,
    }));
    const response = await generateMessage({
      model: "anthropic/claude-sonnet-5-5",
      max_tokens: 1800,
      system:
        safetyPrompt +
        "\nContexto local enviado pelo usuário: " +
        JSON.stringify({
          profile: data.context.profile,
          meals: data.context.meals,
          checkins: data.context.checkins,
          workouts: data.context.workouts,
          recentSets: data.context.workoutSets,
          exerciseLibrary: data.context.exerciseLibrary,
        }),
      messages: [...messages, { role: "user", content: data.message }],
    });
    const text = response.content
      .flatMap((block) => (block.type === "text" ? [block.text] : []))
      .join("\n");
    if (!text) throw new Error("O coach não retornou uma resposta. Tente novamente mais tarde.");
    return { text };
  });
