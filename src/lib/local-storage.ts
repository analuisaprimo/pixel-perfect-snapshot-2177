import { recordsSchema, type Records } from "./forma";

const STORAGE_KEY = "forma.records.v1";

export function readLocalRecords(): Records | null {
  let serialized: string | null;
  try {
    serialized = localStorage.getItem(STORAGE_KEY);
  } catch {
    throw new Error("O navegador não permitiu acessar os dados locais do FORMA.");
  }

  if (serialized === null) return null;

  let value: unknown;
  try {
    value = JSON.parse(serialized);
  } catch {
    throw new Error("Os dados locais do FORMA estão corrompidos e não foram alterados.");
  }

  const parsed = recordsSchema.safeParse(value);
  if (!parsed.success) {
    throw new Error("Os dados locais do FORMA têm um formato inválido e não foram alterados.");
  }
  return parsed.data;
}

export function writeLocalRecords(records: Records) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    throw new Error("Não foi possível salvar. Verifique o espaço e as permissões deste navegador.");
  }
}
