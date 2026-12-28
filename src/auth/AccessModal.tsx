import { useEffect, useRef, useState } from 'react';
import { ROLE_KEYS, ROLES } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { Artwork, InitialAvatar } from '@/components/Artwork';
import { Icon } from '@/components/Icons';
import type { RoleKey } from '@/lib/types';
import { useDemoStore } from '@/lib/useDemoStore';

function AccessModalForm({
  initialRole,
  onClose,
  onSelectRole,
}: {
  initialRole: RoleKey;
  onClose: () => void;
  onSelectRole: (role: RoleKey) => void;
}) {
  const { data, currentProfile } = useDemoStore();
  const [selected, setSelected] = useState<RoleKey>(initialRole);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSelectRole(selected);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="line">
        <h2 id="access-title">Đăng nhập</h2>
        <button type="button" className="icon-btn" title="Đóng" aria-label="Đóng" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <p id="access-help">Chọn một tài khoản trải nghiệm để vào đúng không gian sử dụng.</p>
      <fieldset className="access-list" aria-label="Chọn tài khoản">
        {ROLE_KEYS.map((key) => {
          const meta = ROLES[key];
          const p = currentProfile(key);
          const badge =
            meta.status === 'locked'
              ? 'Tạm khóa'
              : meta.status === 'expired'
                ? 'Premium hết hạn'
                : meta.adminRole
                  ? meta.label
                  : meta.label.replace('Người nghe · ', 'Gói ');
          return (
            <label key={key} className={`access-row ${selected === key ? 'selected' : ''}`}>
              {key === 'artist' ? <Artwork item={data.artists[0]} /> : <InitialAvatar name={p.name} size={40} />}
              <span className="grow">
                <strong className="cut">{p.name}</strong>
                <small>
                  {badge}
                  {meta.email ? ` · ${meta.email}` : ''}
                </small>
              </span>
              <input
                type="radio"
                name="account"
                value={key}
                checked={selected === key}
                onChange={() => setSelected(key)}
                required
              />
            </label>
          );
        })}
      </fieldset>
      <button type="submit" className="access-confirm">
        Tiếp tục <Icon name="arrow" />
      </button>
    </form>
  );
}

export function AccessModal() {
  const { accessModalOpen, accessSelectedRole, closeAccessModal, navigate, role: currentRole } = useAuth();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const initialRole = accessSelectedRole || currentRole;

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (accessModalOpen && !el.open) {
      el.showModal();
      el.scrollTop = 0;
    } else if (!accessModalOpen && el.open) {
      el.close();
    }
  }, [accessModalOpen]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    const el = dialogRef.current;
    if (!el || e.target !== el) return;
    const r = el.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
      closeAccessModal();
    }
  };

  return (
    <dialog
      id="access"
      ref={dialogRef}
      aria-labelledby="access-title"
      aria-describedby="access-help"
      onCancel={closeAccessModal}
      onClick={handleBackdropClick}
    >
      <AccessModalForm
        key={`${initialRole}-${String(accessModalOpen)}`}
        initialRole={initialRole}
        onClose={closeAccessModal}
        onSelectRole={(nextRole) => navigate('home', nextRole)}
      />
    </dialog>
  );
}
