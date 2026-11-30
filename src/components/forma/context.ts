import { createContext, useContext } from "react";
import type { Records } from "@/lib/forma";

export type ModalKind = "profile" | "checkin" | "meal" | null;
type FormaContext = Records & {
  accessCode: string | null;
  loading: boolean;
  locked: boolean;
  storageError: string;
  modal: ModalKind;
  setModal: (modal: ModalKind) => void;
  unlock: (code: string) => void;
  lock: () => void;
  updateRecords: (patch: Partial<Records>) => void;
};

export const Context = createContext<FormaContext | null>(null);

export function useForma() {
  const context = useContext(Context);
  if (!context) throw new Error("FORMA context missing");
  return context;
}
