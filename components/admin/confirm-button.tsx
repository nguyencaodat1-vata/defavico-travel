"use client";

import { useState, useTransition } from "react";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { ActionResult } from "@/lib/action-result";

/** Nút mở hộp xác nhận rồi gọi action. Action lỗi thì hộp vẫn mở và hiện lý do. */
export function ConfirmButton({ children, title, description, confirmLabel, onConfirm, onDone, variant = "destructive", size = "default", disabled }: {
  children: React.ReactNode;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => Promise<ActionResult<unknown>>;
  onDone?: () => void;
  variant?: React.ComponentProps<typeof Button>["variant"];
  size?: React.ComponentProps<typeof Button>["size"];
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <>
      <Button type="button" variant={variant} size={size} disabled={disabled} onClick={() => { setError(null); setOpen(true); }}>
        {children}
      </Button>
      <AlertDialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Hủy</AlertDialogCancel>
            <Button
              variant={variant}
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  try {
                    const result = await onConfirm();
                    if (!result.ok) return setError(result.message);
                    setOpen(false);
                    onDone?.();
                  } catch {
                    setError("Không kết nối được máy chủ. Hãy thử lại.");
                  }
                })
              }
            >
              {pending && <Spinner data-icon="inline-start" />}
              {confirmLabel}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
