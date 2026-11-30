import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FormaProvider } from "@/components/forma/provider";
import { useForma } from "@/components/forma/context";
import { AppShell } from "@/components/forma/shell";
import { verifyAccessCode } from "@/lib/access.functions";
import { createEmptyRecords } from "@/lib/forma";
import { writeLocalRecords } from "@/lib/local-storage";

vi.mock("@tanstack/react-router", () => ({
  useLocation: () => "/",
  Link: () => null,
}));
vi.mock("@/lib/access.functions", () => ({ verifyAccessCode: vi.fn() }));

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
});

describe("FORMA shared context", () => {
  it("shares provider updates with consumers after a rerender", async () => {
    function Consumer() {
      const { modal, setModal } = useForma();
      return <input aria-label="modal" value={modal ?? ""} onChange={() => setModal("checkin")} />;
    }
    const app = (
      <FormaProvider>
        <Consumer />
      </FormaProvider>
    );
    const { rerender } = render(app);
    await act(async () => {});
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "checkin" } });
    rerender(app);
    expect(screen.getByRole("textbox")).toHaveValue("checkin");
  });

  it("mounts the real shell and lock screen within the provider", async () => {
    render(
      <FormaProvider>
        <AppShell>
          <span />
        </AppShell>
      </FormaProvider>,
    );
    await act(async () => {});
    expect(screen.getByLabelText("Código de acesso")).toBeEnabled();
    expect(screen.queryByRole("button", { name: /biometria|face id/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/e-mail|email/i)).not.toBeInTheDocument();
  });

  it("unlocks the app after the server confirms the code", async () => {
    vi.mocked(verifyAccessCode).mockResolvedValue({ ok: true });
    const records = createEmptyRecords();
    records.profile.onboarded = true;
    writeLocalRecords(records);
    render(
      <FormaProvider>
        <AppShell>
          <span />
        </AppShell>
      </FormaProvider>,
    );
    await act(async () => {});

    fireEvent.change(screen.getByLabelText("Código de acesso"), { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Desbloquear" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Bloquear o app" })).toBeVisible(),
    );
    expect(verifyAccessCode).toHaveBeenCalledWith({ data: { code: "123456" } });
  });
});
