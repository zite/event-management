import type { ReactNode } from 'react';
import { Button, Dialog } from '@project/shared/ui';

/**
 * The confirm step before any email goes out. Like the kit's ConfirmDialog in
 * its primary tone, but the button can wait for a recipient count and stays
 * disabled when there is nobody to send to.
 */
export function SendConfirm({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirmLabel,
  onConfirm,
  pending,
  disabled,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  pending?: boolean;
  disabled?: boolean;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={o => !pending && onOpenChange(o)}
      size="sm"
      title={title}
      description={description}
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={pending}>
            Not now
          </Button>
          <Button variant="primary" loading={pending} disabled={disabled} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Dialog>
  );
}
