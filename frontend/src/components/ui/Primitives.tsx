import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={props.type ?? 'button'}
      className={`ui-btn ui-btn--${variant} ui-btn--${size} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}

export function StatCard({
  label,
  value,
  subtext,
}: {
  label: string;
  value: string | number;
  subtext?: string;
}) {
  return (
    <article className="dash-stat">
      <p className="dash-stat__label">{label}</p>
      <strong className="dash-stat__value">{value}</strong>
      {subtext ? <p className="dash-stat__sub">{subtext}</p> : null}
    </article>
  );
}

export function StatusBanner({
  message,
  isError = false,
}: {
  message: string;
  isError?: boolean;
}) {
  if (!message) return null;
  return (
    <p
      className={`dash-status ${isError ? 'dash-status--error' : ''}`}
      role="status"
      aria-live="polite"
    >
      {message}
    </p>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="dash-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="dash-modal" role="dialog" aria-modal="true" aria-label={title}>
        <header className="dash-modal__header">
          <h3>{title}</h3>
          <button type="button" className="dash-modal__close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>
        <div className="dash-modal__body">{children}</div>
      </section>
    </div>
  );
}
