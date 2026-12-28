import { useDemoStore } from '@/lib/useDemoStore';

export function Toast() {
  const { toastMessage } = useDemoStore();
  return (
    <div id="toast" hidden={!toastMessage} role="status">
      {toastMessage || ''}
    </div>
  );
}
