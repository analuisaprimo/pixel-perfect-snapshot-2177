import { useEffect, useRef, useState, type ReactNode } from "react";
import { createEmptyRecords, type Records } from "@/lib/forma";
import { readLocalRecords, writeLocalRecords } from "@/lib/local-storage";
import { Context, type ModalKind } from "./context";

export function FormaProvider({ children }: { children: ReactNode }) {
  const [records, setRecords] = useState<Records>(createEmptyRecords);
  const recordsRef = useRef(records);
  const [hydrated, setHydrated] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [accessCode, setAccessCode] = useState<string | null>(null);
  const [locked, setLocked] = useState(true);
  const [modal, setModal] = useState<ModalKind>(null);

  useEffect(() => {
    try {
      const saved = readLocalRecords();
      if (saved) {
        recordsRef.current = saved;
        setRecords(saved);
      }
    } catch (error) {
      setStorageError(
        error instanceof Error ? error.message : "Não foi possível carregar os dados locais.",
      );
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (hydrated && !locked && !storageError && !records.profile.onboarded) {
      setModal("profile");
    }
  }, [hydrated, locked, records.profile.onboarded, storageError]);

  function updateRecords(patch: Partial<Records>) {
    if (!hydrated) throw new Error("Os dados locais ainda estão sendo carregados.");
    if (storageError) throw new Error(storageError);

    const next = { ...recordsRef.current, ...patch };
    try {
      writeLocalRecords(next);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Não foi possível salvar os dados locais.";
      setStorageError(message);
      throw error;
    }
    recordsRef.current = next;
    setRecords(next);
  }

  function unlock(code: string) {
    setAccessCode(code);
    setLocked(false);
  }

  function lock() {
    setModal(null);
    setAccessCode(null);
    setLocked(true);
  }

  const loading = !hydrated;

  return (
    <Context.Provider
      value={{
        ...records,
        accessCode,
        loading,
        locked,
        storageError,
        modal,
        setModal,
        unlock,
        lock,
        updateRecords,
      }}
    >
      {children}
    </Context.Provider>
  );
}
