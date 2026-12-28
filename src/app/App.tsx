import { AccessModal } from '@/auth/AccessModal';
import { AuthProvider, useAuth } from '@/auth/AuthContext';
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
