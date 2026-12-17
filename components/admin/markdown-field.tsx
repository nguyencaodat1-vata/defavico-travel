"use client";

import { BoldIcon, Heading2Icon, ImageIcon, ItalicIcon, LinkIcon, ListIcon } from "lucide-react";
import { Fragment, useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { type Inline, parseRichText } from "@/lib/text/rich-text";
import { cn } from "@/lib/utils";
import { applyMarkdown, type MarkdownAction } from "@/modules/site-content/lib/markdown-edit";

const TOOLS: { action: MarkdownAction; label: string; shortcut?: string; icon: React.ReactNode }[] = [
  { action: "heading", label: "Tiêu đề", icon: <Heading2Icon /> },
  { action: "bold", label: "Chữ đậm", shortcut: "B", icon: <BoldIcon /> },
  { action: "italic", label: "Chữ nghiêng", shortcut: "I", icon: <ItalicIcon /> },
  { action: "list", label: "Danh sách", icon: <ListIcon /> },
  { action: "link", label: "Liên kết", shortcut: "K", icon: <LinkIcon /> },
  { action: "image", label: "Ảnh", icon: <ImageIcon /> },
];

const DEFAULT_HINT = "Dòng bắt đầu bằng ## là tiêu đề, bắt đầu bằng - là danh sách. Cách một dòng trống để tách đoạn.";

function InlineNodes({ nodes }: { nodes: Inline[] }) {
  return nodes.map((node, i) => {
    if (node.type === "text") return <Fragment key={i}>{node.text}</Fragment>;
    if (node.type === "link") {
      return (
        <a key={i} href={node.href} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4">
          {node.text}
        </a>
      );
    }
    const Tag = node.type;
    return (
      <Tag key={i}>
        <InlineNodes nodes={node.children} />
      </Tag>
    );
  });
}

/** Xem trước bằng đúng bộ phân tích của trang khách (`lib/text/rich-text.ts`). */
export function MarkdownPreview({ source, className }: { source: string; className?: string }) {
  const blocks = parseRichText(source);
  if (blocks.length === 0) return <p className={cn("text-sm text-muted-foreground", className)}>Chưa có nội dung.</p>;
  return (
    <div className={cn("space-y-3 text-sm leading-relaxed", className)}>
      {blocks.map((block, i) => {
        if (block.type === "heading") {
          const Tag = block.level === 2 ? "h3" : "h4";
          return (
            <Tag key={i} className={cn("pt-1 font-semibold", block.level === 2 ? "text-lg" : "text-base")}>
              <InlineNodes nodes={block.children} />
            </Tag>
          );
        }
        if (block.type === "list") {
          return (
            <ul key={i} className="list-disc space-y-1 pl-5">
              {block.items.map((item, j) => (
                <li key={j}>
                  <InlineNodes nodes={item} />
                </li>
              ))}
            </ul>
          );
        }
        if (block.type === "image") {
          // Ảnh có thể ở host bất kỳ nên không đi qua next/image.
          // eslint-disable-next-line @next/next/no-img-element
          return <img key={i} src={block.src} alt={block.alt} loading="lazy" className="max-h-72 rounded-md border" />;
        }
        return (
          <p key={i}>
            {block.lines.map((line, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                <InlineNodes nodes={line} />
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

/**
 * Ô soạn nội dung theo markdown giới hạn: thanh công cụ (tiêu đề, đậm, nghiêng, danh sách, liên kết,
 * ảnh) và tab xem trước dùng cùng bộ phân tích với trang khách. Phím tắt Ctrl/Cmd + B, I, K.
 */
export function MarkdownField({ label, value, onChange, description = DEFAULT_HINT, error, disabled, className, rows = 14 }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  description?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
  rows?: number;
}) {
  const id = useId();
  const [chosenMode, setMode] = useState<"edit" | "preview">("edit");
  /** Có lỗi thì luôn ở chế độ soạn để con trỏ vào được ô. */
  const mode = error ? "edit" : chosenMode;
  const ref = useRef<HTMLTextAreaElement>(null);
  const pendingSelection = useRef<{ start: number; end: number } | null>(null);

  useLayoutEffect(() => {
    const selection = pendingSelection.current;
    if (!selection || !ref.current) return;
    pendingSelection.current = null;
    ref.current.focus();
    ref.current.setSelectionRange(selection.start, selection.end);
  });

  function apply(action: MarkdownAction) {
    const el = ref.current;
    if (!el || disabled) return;
    const edit = applyMarkdown(action, value, el.selectionStart, el.selectionEnd);
    pendingSelection.current = { start: edit.start, end: edit.end };
    onChange(edit.value);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
    const action = event.key === "b" ? "bold" : event.key === "i" ? "italic" : event.key === "k" ? "link" : null;
    if (!action) return;
    event.preventDefault();
    apply(action);
  }

  const describedBy = [description && `${id}-mo-ta`, error && `${id}-loi`].filter(Boolean).join(" ") || undefined;

  return (
    <Field data-invalid={!!error || undefined} className={className}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <div role="group" aria-label="Chế độ xem" className="flex gap-1">
          {(["edit", "preview"] as const).map((m) => (
            <Button key={m} type="button" size="sm" variant={mode === m ? "secondary" : "ghost"} aria-pressed={mode === m} onClick={() => setMode(m)}>
              {m === "edit" ? "Soạn" : "Xem trước"}
            </Button>
          ))}
        </div>
      </div>
      {mode === "edit" ? (
        <>
          <div role="toolbar" aria-label={`Định dạng ${label}`} className="flex flex-wrap gap-1">
            {TOOLS.map((tool) => (
              <Button
                key={tool.action}
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={disabled}
                aria-label={tool.label}
                title={tool.shortcut ? `${tool.label} (Ctrl/Cmd + ${tool.shortcut})` : tool.label}
                onClick={() => apply(tool.action)}
              >
                {tool.icon}
              </Button>
            ))}
          </div>
          <Textarea
            id={id}
            ref={ref}
            value={value}
            rows={rows}
            disabled={disabled}
            spellCheck
            aria-invalid={!!error || undefined}
            aria-describedby={describedBy}
            className="min-h-64 font-mono text-[0.8125rem] leading-relaxed"
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKeyDown}
          />
        </>
      ) : (
        <div id={id} className="min-h-40 rounded-md border bg-card p-4" aria-live="polite">
          <MarkdownPreview source={value} />
        </div>
      )}
      {description && <FieldDescription id={`${id}-mo-ta`}>{description}</FieldDescription>}
      {error && <FieldError id={`${id}-loi`}>{error}</FieldError>}
    </Field>
  );
}
