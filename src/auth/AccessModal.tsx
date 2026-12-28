import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { ROLE_KEYS, ROLES } from '@/auth/permissions';
import { Artwork, InitialAvatar } from '@/components/Artwork';
import { Icon } from '@/components/Icons';
import { useDemoStore } from '@/lib/demoStore';
import type { RoleKey } from '@/lib/types';

export function AccessModal() {
  const { accessModalOpen, accessSelectedRole, closeAccessModal, navigate, role: currentRole } = useAuth();
  const { data, currentProfile } = useDemoStore();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [selected, setSelected] = useState<RoleKey>(accessSelectedRole || currentRole);

  useEffect(() => {
    if (accessSelectedRole) setSelected(accessSelectedRole);
  }, [accessSelectedRole, accessModalOpen]);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('home', selected);
  };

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
      <form onSubmit={handleSubmit}>
        <div className="line">
          <h2 id="access-title">Đăng nhập</h2>
          <button type="button" className="icon-btn" title="Đóng" aria-label="Đóng" onClick={closeAccessModal}>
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
    </dialog>
  );
}
