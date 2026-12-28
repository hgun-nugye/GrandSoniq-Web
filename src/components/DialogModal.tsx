import { useEffect, useRef } from 'react';
import { Icon } from '@/components/Icons';

export function DialogModal({
  open,
  title,
  onClose,
  children,
  busy = false,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      el.scrollTop = 0;
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  const handleBackdrop = (e: React.MouseEvent<HTMLDialogElement>) => {
    const el = ref.current;
    if (!el || busy || e.target !== el) return;
    const r = el.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
      onClose();
    }
  };

  return (
    <dialog
      id="dialog"
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        if (busy) {
          e.preventDefault();
          return;
        }
        onClose();
      }}
      onClick={handleBackdrop}
    >
      {open ? (
        <>
          <div className="line head">
            <h2 id="dialog-title">{title}</h2>
            <button
              type="button"
              className="icon-btn"
              title="Đóng"
              aria-label="Đóng"
              disabled={busy}
              onClick={onClose}
            >
              <Icon name="close" />
            </button>
          </div>
          <div id="dialog-body">{children}</div>
        </>
      ) : null}
    </dialog>
  );
}

export function InfoList({ rows }: { rows: Array<[string, string | number]> }) {
  return (
    <div className="info">
      {rows.map(([label, value], i) => (
        <div key={i}>
          <small>{label}</small>
          {value}
        </div>
      ))}
    </div>
  );
}
