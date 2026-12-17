"use client";

import { SaveIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

/** Thanh lưu dính đáy form: trạng thái thay đổi, lỗi chung, nút lưu và các nút phụ. */
export function AdminFormBar({ dirty, pending, error, saveLabel = "Lưu thay đổi", children }: {
  dirty: boolean;
  pending: boolean;
  error: string | null;
  saveLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-8 flex flex-wrap items-center justify-between gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur supports-backdrop-filter:bg-background/80 sm:-mx-6 sm:px-6">
      <div className="min-w-0 flex-1 text-sm" aria-live="polite">
        {error ? (
          <p role="alert" className="text-destructive">{error}</p>
        ) : dirty ? (
          <p className="text-muted-foreground">Có thay đổi chưa lưu.</p>
        ) : (
          <p className="text-muted-foreground">Chưa có thay đổi.</p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {children}
        <Button type="submit" disabled={pending}>
          {pending ? <Spinner data-icon="inline-start" /> : <SaveIcon data-icon="inline-start" />}
          {saveLabel}
        </Button>
      </div>
    </div>
  );
}
