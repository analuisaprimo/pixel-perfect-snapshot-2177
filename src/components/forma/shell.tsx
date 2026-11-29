import { type ReactNode } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import {
  Home,
  Dumbbell,
  Sparkles,
  Utensils,
  ChartNoAxesCombined,
  Bell,
  LockKeyhole,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useForma } from "./provider";
import { AppModals } from "./modals";
import { LockScreen } from "./lock-screen";

export function AppShell({ children }: { children: ReactNode }) {
  const { profile, demo, setModal, locked, loading, lock, authError, user } = useForma();
  const path = useLocation({ select: (location) => location.pathname });
  const nav = [
    { to: "/" as const, label: "Hoje", icon: Home },
    { to: "/treino" as const, label: "Treino", icon: Dumbbell },
    { to: "/ia" as const, label: "IA Coach", icon: Sparkles },
    { to: "/nutricao" as const, label: "Nutrição", icon: Utensils },
    { to: "/progresso" as const, label: "Progresso", icon: ChartNoAxesCombined },
  ];

  if (locked || (authError && !user)) return <LockScreen />;
  if (loading)
    return (
      <main className="lock-screen">
        <p className="subtle">Conectando ao seu espaço FORMA…</p>
      </main>
    );

  return (
    <>
      <div className="app-shell">
        <header className="topbar">
          <Link to="/" className="wordmark" aria-label="FORMA início">
            <span className="brand-symbol" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            FORMA<span className="text-primary">.</span>
          </Link>
          <div className="top-actions">
            <Button variant="ghost" size="icon" aria-label="Bloquear o app" onClick={lock}>
              <LockKeyhole size={17} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Check-in de hoje"
              onClick={() => setModal("checkin")}
              className="relative"
            >
              <Bell size={19} />
              <span className="absolute top-1.5 right-2 h-1 w-1 rounded-full bg-primary" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Editar perfil"
              onClick={() => setModal("profile")}
            >
              <span className="avatar">{(profile.name || "F").slice(0, 1).toUpperCase()}</span>
            </Button>
          </div>
        </header>
        {children}
        <footer className="footer-note">
          Orientação educativa, não substitui médico, nutricionista ou personal.
          {demo && (
            <div className="demo-badge justify-center mt-3">
              <span className="h-1 w-1 bg-primary rounded-full" /> Prévia com dados de exemplo
            </div>
          )}
        </footer>
      </div>
      <nav className="bottom-nav" aria-label="Navegação principal">
        {nav.map(({ to, label, icon: Icon }, index) => (
          <Link
            key={to}
            to={to}
            className={`nav-item ${path === to ? "active" : ""} ${index === 2 ? "nav-ai" : ""}`}
            aria-current={path === to ? "page" : undefined}
          >
            {index === 2 ? (
              <span className="ai-button">
                <Icon />
              </span>
            ) : (
              <Icon />
            )}
            <span>{label}</span>
          </Link>
        ))}
      </nav>
      <AppModals />
    </>
  );
}
