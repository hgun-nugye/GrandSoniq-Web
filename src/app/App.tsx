import { AccessModal } from '@/auth/AccessModal';
import { AuthProvider } from '@/auth/AuthContext';
import { useAuth } from '@/auth/useAuth';
import { ConsoleLayout } from '@/app/ConsoleLayout';
import { Toast } from '@/components/Toast';
import { IntroPage } from '@/features/intro/IntroPage';
import { AudioProvider } from '@/lib/audioContext';
import { DemoStoreProvider } from '@/lib/demoStore';

function RootView() {
  const { mode } = useAuth();
  return (
    <>
      {mode === 'intro' ? <IntroPage /> : <ConsoleLayout />}
      <AccessModal />
      <Toast />
    </>
  );
}

export function App() {
  return (
    <DemoStoreProvider>
      <AudioProvider>
        <AuthProvider>
          <RootView />
        </AuthProvider>
      </AudioProvider>
    </DemoStoreProvider>
  );
}
