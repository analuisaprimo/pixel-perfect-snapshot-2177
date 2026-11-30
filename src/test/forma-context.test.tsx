import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FormaProvider } from '@/components/forma/provider';
import { useForma } from '@/components/forma/context';
import { AppShell } from '@/components/forma/shell';

const router = vi.hoisted(() => ({ invalidate: vi.fn() }));

vi.mock('@tanstack/react-router', () => ({
  useRouter: () => router,
  useLocation: () => '/',
  Link: () => null,
}));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { auth: {
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
    getSession: async () => ({ data: { session: null }, error: null }),
  } },
}));
vi.mock('@/lib/access.functions', () => ({ verifyAccessCode: vi.fn() }));

afterEach(cleanup);

describe('FORMA shared context', () => {
  it('shares provider updates with consumers after a rerender', async () => {
    function Consumer() {
      const { modal, setModal } = useForma();
      return <input aria-label="modal" value={modal ?? ''} onChange={() => setModal('checkin')} />;
    }
    const client = new QueryClient();
    const app = <QueryClientProvider client={client}><FormaProvider><Consumer /></FormaProvider></QueryClientProvider>;
    const { rerender } = render(app);
    await act(async () => {});
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'checkin' } });
    rerender(<QueryClientProvider client={client}><FormaProvider><Consumer /></FormaProvider></QueryClientProvider>);
    expect(screen.getByRole('textbox')).toHaveValue('checkin');
  });

  it('mounts the real shell and lock screen within the provider', async () => {
    render(<QueryClientProvider client={new QueryClient()}><FormaProvider><AppShell><span /></AppShell></FormaProvider></QueryClientProvider>);
    await act(async () => {});
    expect(screen.getByLabelText('Código de acesso')).toBeEnabled();
  });
});