import { afterEach, describe, expect, it } from "vitest";
import { createEmptyRecords } from "@/lib/forma";
import { readLocalRecords, writeLocalRecords } from "@/lib/local-storage";

afterEach(() => localStorage.clear());

describe("local FORMA records", () => {
  it("persists and restores profile and activity records", () => {
    const records = createEmptyRecords();
    records.profile.name = "Ana";
    records.profile.onboarded = true;
    records.meals.push({
      id: "meal-1",
      day: "2026-11-29",
      name: "Almoço",
      calories: 620,
      protein: 55,
      carbs: 72,
      fat: 12,
      created_at: "2026-11-29T12:00:00.000Z",
    });

    writeLocalRecords(records);

    expect(readLocalRecords()).toEqual(records);
  });

  it("does not replace unreadable saved data with empty records", () => {
    localStorage.setItem("forma.records.v1", "{invalid");

    expect(() => readLocalRecords()).toThrow("corrompidos");
    expect(localStorage.getItem("forma.records.v1")).toBe("{invalid");
  });

  it("returns no records when the browser has no saved data", () => {
    expect(readLocalRecords()).toBeNull();
  });
});
