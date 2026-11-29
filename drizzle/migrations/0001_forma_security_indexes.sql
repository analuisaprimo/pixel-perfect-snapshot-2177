REVOKE EXECUTE ON FUNCTION public.create_forma_profile() FROM PUBLIC, anon, authenticated;
CREATE INDEX meals_user_created ON public.meals(user_id,created_at);
CREATE INDEX workouts_user_created ON public.workouts(user_id,created_at);
CREATE INDEX sets_user ON public.workout_sets(user_id);
CREATE INDEX coach_user_created ON public.coach_messages(user_id,created_at);