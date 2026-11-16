import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Warning, X } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Button } from './Button';
import { cn } from './cn';

const overlayClass =
  'fixed inset-0 z-50 bg-[rgb(var(--shadow)/0.32)] backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0';

/**
 * Radix focuses the first tabbable element, which is the Close button. Prefer
 * an element marked data-autofocus, then the first form field.
 */
function focusFirstField(event: Event, fields: boolean) {
  const root = event.currentTarget as HTMLElement | null;
  const target =
    root?.querySelector<HTMLElement>('[data-autofocus]') ??
    (fields ? root?.querySelector<HTMLElement>('input:not([type=hidden]):not([disabled]), textarea:not([disabled]), select:not([disabled])') : null);
  event.preventDefault();
  (target ?? root)?.focus({ preventScroll: true });
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'md',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={overlayClass} />
        <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-4">
          <DialogPrimitive.Content
            onOpenAutoFocus={e => focusFirstField(e, true)}
            className={cn(
              'pointer-events-auto relative flex max-h-[min(88dvh,820px)] w-full flex-col overflow-hidden rounded-xl border border-line bg-card shadow-pop',
              'duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
              'data-[state=closed]:zoom-out-[0.98] data-[state=open]:zoom-in-[0.98] data-[state=open]:slide-in-from-bottom-2',
              size === 'sm' && 'max-w-[420px]',
              size === 'md' && 'max-w-[560px]',
              size === 'lg' && 'max-w-[760px]',
            )}
          >
            <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-6">
              <div className="min-w-0">
                <DialogPrimitive.Title className="font-display text-display-sm font-semibold text-ink">{title}</DialogPrimitive.Title>
                {description ? (
                  <DialogPrimitive.Description className="mt-1 text-body text-ink-2">{description}</DialogPrimitive.Description>
                ) : (
                  <DialogPrimitive.Description className="sr-only">{typeof title === 'string' ? title : 'Dialog'}</DialogPrimitive.Description>
                )}
              </div>
              <DialogPrimitive.Close asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Close" className="-mr-2 -mt-1">
                  <X size={18} />
                </Button>
              </DialogPrimitive.Close>
            </div>
            {children && <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">{children}</div>}
            {footer && <div className="flex items-center justify-end gap-2 border-t border-line bg-paper/60 px-6 py-4">{footer}</div>}
          </DialogPrimitive.Content>
        </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function Sheet({
  open,
  onOpenChange,
  title,
  eyebrow,
  actions,
  children,
  footer,
  width = 'md',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  eyebrow?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: 'md' | 'lg';
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        {/* Lighter than a dialog's: the list beside a sheet should stay readable. */}
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[rgb(var(--shadow)/0.16)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          onOpenAutoFocus={e => focusFirstField(e, false)}
          className={cn(
            'fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-line bg-card shadow-sheet',
            'duration-300 ease-out-expo data-[state=open]:animate-in data-[state=closed]:animate-out',
            'data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right-8 data-[state=open]:fade-in-0',
            width === 'md' ? 'sm:max-w-[540px]' : 'sm:max-w-[720px]',
          )}
        >
          <div className="flex items-start gap-3 border-b border-line px-6 pb-5 pt-5">
            <div className="min-w-0 flex-1">
              {eyebrow && <div className="mb-1 text-micro uppercase text-ink-3">{eyebrow}</div>}
              <DialogPrimitive.Title className="truncate font-display text-display-sm font-semibold text-ink">{title}</DialogPrimitive.Title>
              <DialogPrimitive.Description className="sr-only">{typeof title === 'string' ? title : 'Details'}</DialogPrimitive.Description>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {actions}
              <DialogPrimitive.Close asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Close">
                  <X size={18} />
                </Button>
              </DialogPrimitive.Close>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          {footer && <div className="flex items-center justify-end gap-2 border-t border-line px-6 py-4">{footer}</div>}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** For destructive or irreversible actions. The confirm button shows its own pending state. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  pending,
  tone = 'danger',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  pending?: boolean;
  tone?: 'danger' | 'primary';
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={o => !pending && onOpenChange(o)}
      size="sm"
      title={
        <span className="flex items-center gap-2.5">
          {tone === 'danger' && (
            <span className="grid size-8 place-items-center rounded-full bg-danger/10 text-danger">
              <Warning size={18} weight="bold" />
            </span>
          )}
          {title}
        </span>
      }
      description={description}
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={pending}>
            Keep it
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} loading={pending} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
}
