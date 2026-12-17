"use client";

import { ImagesIcon, SearchIcon } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { searchMediaLibrary } from "@/modules/media/actions/media";
import type { MediaItem } from "@/modules/media/schemas/media";

type State = { status: "loading" | "ready" | "error"; items: MediaItem[]; page: number; hasMore: boolean; message?: string };

const INITIAL: State = { status: "loading", items: [], page: 1, hasMore: false };

/** Hộp chọn một ảnh đã tải lên, tìm theo tên tệp hoặc mô tả. */
export function MediaPickerDialog({ open, onOpenChange, onSelect }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (item: MediaItem) => void;
}) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState<State>(INITIAL);
  const request = useRef(0);

  const load = useCallback(async (q: string, page: number) => {
    const current = ++request.current;
    setState((s) => ({ ...s, status: "loading" }));
    try {
      const result = await searchMediaLibrary({ q, page });
      if (current !== request.current) return;
      if (!result.ok) return setState((s) => ({ ...s, status: "error", message: result.message }));
      setState((s) => ({
        status: "ready",
        items: page === 1 ? result.data.items : [...s.items, ...result.data.items],
        page,
        hasMore: result.data.hasMore,
      }));
    } catch {
      if (current === request.current) {
        setState((s) => ({ ...s, status: "error", message: "Không kết nối được máy chủ. Hãy thử lại." }));
      }
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => void load(query.trim(), 1), query ? 250 : 0);
    return () => clearTimeout(timer);
  }, [open, query, load]);

  function change(next: boolean) {
    onOpenChange(next);
    if (!next) {
      request.current++;
      setQuery("");
      setState(INITIAL);
    }
  }

  const firstLoad = state.status === "loading" && state.items.length === 0;

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent showCloseButton={false} className="flex max-h-[calc(100dvh-2rem)] flex-col gap-4 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Chọn ảnh từ thư viện</DialogTitle>
          <DialogDescription>Ảnh nhân viên đã tải lên, mới nhất ở trên.</DialogDescription>
        </DialogHeader>
        <InputGroup>
          <InputGroupAddon>
            <SearchIcon aria-hidden />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên tệp hoặc mô tả"
            aria-label="Tìm ảnh"
            maxLength={100}
          />
        </InputGroup>

        <div className="-mx-1 min-h-40 flex-1 overflow-y-auto px-1 py-1" aria-busy={state.status === "loading"}>
          {state.status === "error" && (
            <Alert variant="destructive" className="mb-3">
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
          )}
          {firstLoad ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              <span className="sr-only">Đang tải ảnh</span>
              {Array.from({ length: 8 }, (_, i) => (
                <Skeleton key={i} className="aspect-square w-full" />
              ))}
            </div>
          ) : state.items.length === 0 && state.status === "ready" ? (
            <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground">
              <ImagesIcon aria-hidden className="size-6" />
              {query.trim() ? "Không có ảnh nào khớp." : "Thư viện chưa có ảnh. Hãy dùng nút “Tải ảnh lên”."}
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {state.items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(item);
                      change(false);
                    }}
                    className="group grid w-full gap-1.5 rounded-md p-1 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <span className="relative block aspect-square overflow-hidden rounded-md border bg-muted">
                      <Image src={item.url} alt="" fill unoptimized sizes="(min-width: 768px) 170px, 45vw" className="object-cover" />
                    </span>
                    <span className="truncate text-xs">{item.fileName}</span>
                    {item.alt && <span className="sr-only">, {item.alt}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <DialogFooter className="items-center sm:justify-between">
          <span className="text-xs text-muted-foreground" aria-live="polite">
            {state.status === "ready" && state.items.length > 0 ? `${state.items.length.toLocaleString("vi-VN")} ảnh` : ""}
          </span>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button type="button" variant="outline" onClick={() => change(false)}>
              Đóng
            </Button>
            {state.hasMore && (
              <Button type="button" variant="secondary" disabled={state.status === "loading"} onClick={() => void load(query.trim(), state.page + 1)}>
                {state.status === "loading" && <Spinner aria-hidden data-icon="inline-start" />}
                Xem thêm
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
