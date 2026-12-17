"use client";

import { type RefObject, useEffect, useState, useTransition } from "react";
import { toast } from "@/components/ui/toast";
import type { ActionResult, FieldErrors } from "@/lib/action-result";

const LEAVE_MESSAGE = "Bạn có thay đổi chưa lưu. Rời trang này sẽ mất các thay đổi đó.";

/** Cảnh báo khi đóng tab, tải lại hoặc bấm liên kết trong trang lúc còn thay đổi chưa lưu. */
export function useUnsavedGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement) || (anchor.target && anchor.target !== "_self") || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin || (url.pathname === window.location.pathname && url.search === window.location.search)) return;
      if (!window.confirm(LEAVE_MESSAGE)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);
}

type Saved = { updatedAt: string };

/**
 * Trạng thái chung của form quản trị: giá trị, lỗi theo trường, gửi qua Server Action, cảnh báo
 * thay đổi chưa lưu, và đưa con trỏ vào ô sai đầu tiên.
 */
export function useAdminForm<T, R extends Saved>({ formRef, initial, updatedAt, submit, onSaved }: {
  /** Form để tìm ô sai đầu tiên; gắn vào `<form ref>` ở nơi gọi. */
  formRef: RefObject<HTMLFormElement | null>;
  initial: T;
  updatedAt: string;
  submit: (values: T, updatedAt: string) => Promise<ActionResult<R>>;
  onSaved?: (data: R) => void;
}) {
  const [values, setValues] = useState<T>(initial);
  const [baseline, setBaseline] = useState(() => JSON.stringify(initial));
  const [version, setVersion] = useState(updatedAt);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [focusTick, setFocusTick] = useState(0);
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify(values) !== baseline;

  useUnsavedGuard(dirty);

  useEffect(() => {
    if (focusTick === 0) return;
    const first = formRef.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"], [data-invalid="true"] :is(input, textarea, button, [role="switch"], [role="combobox"])',
    );
    first?.focus();
    first?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [focusTick, formRef]);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    startTransition(async () => {
      try {
        const result = await submit(values, version);
        if (!result.ok) {
          setErrors(result.fieldErrors ?? {});
          setFormError(result.message);
          setFocusTick((n) => n + 1);
          return;
        }
        setErrors({});
        setFormError(null);
        setBaseline(JSON.stringify(values));
        setVersion(result.data.updatedAt);
        toast.add({ title: result.message ?? "Đã lưu.", type: "success", timeout: 2500 });
        onSaved?.(result.data);
      } catch {
        setFormError("Không kết nối được máy chủ. Hãy thử lại.");
      }
    });
  }

  return { values, setValues, errors, formError, pending, dirty, onSubmit, version, setVersion };
}
