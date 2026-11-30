import { createContext, useContext } from 'react';
import type { User } from '@supabase/supabase-js';
import type { Profile, Meal, Checkin, Workout, CoachMessage } from '@/lib/forma';

export type ModalKind = 'profile' | 'checkin' | 'meal' | null;
export type Records = { profile: Profile; meals: Meal[]; checkins: Checkin[]; workouts: Workout[]; messages: CoachMessage[] };
type FormaContext = Records & { user: User | null; loading: boolean; demo: boolean; locked: boolean; authError: string; modal: ModalKind; setModal: (modal: ModalKind) => void; unlock: () => void; lock: () => void; retryAuth: () => void; refresh: () => Promise<void>; updateDemo: (patch: Partial<Records>) => void };

// Keep the context outside the component's Fast Refresh boundary so a provider
// update cannot leave mounted consumers subscribed to a different instance.
export const Context = createContext<FormaContext | null>(null);

export function useForma() {
  const context = useContext(Context);
  if (!context) throw new Error('FORMA context missing');
  return context;
}