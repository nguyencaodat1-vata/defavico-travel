"use client";

import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon, InboxIcon, SearchIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { parseAsInteger, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useId, useRef, useState, useTransition } from "react";
import type { InquiryStatus } from "@/lib/db/schemas/inquiry.schema";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/modules/audit/lib/format";
import { exportInquiriesCsv, searchInquiries } from "@/modules/inquiries/actions/manage";
import { InquiryStatusBadge } from "@/modules/inquiries/components/inquiry-status-badge";
import {
  ASSIGNEE_FILTER_LABELS,
  ASSIGNEE_PARAM,
  ASSIGNEE_SLUGS,
  type AssigneeFilter,
  assigneeFromSlug,
  assigneeSlug,
  PAGE_PARAM,
  STATUS_PARAM,
  STATUS_SLUG_VALUES,
  STATUS_SLUGS,
  statusFromSlug,
} from "@/modules/inquiries/lib/inbox-params";
import { INQUIRY_KIND_LABELS, INQUIRY_STATUS_LABELS, INQUIRY_STATUSES } from "@/modules/inquiries/lib/status";
import type { InboxPage, InboxRow } from "@/modules/inquiries/queries/admin";
import { SEARCH_MAX_LENGTH } from "@/modules/inquiries/lib/search";

/**
 * Hộp thư yêu cầu. Trạng thái, người phụ trách và số trang nằm trên URL (nuqs, không tải lại trang);
 * từ khóa tìm kiếm chỉ ở trạng thái client và đi trong thân Server Action, không bao giờ lên URL.
 */

const PARAMS = {
  status: parseAsStringLiteral(STATUS_SLUG_VALUES),
  assignee: parseAsStringLiteral(ASSIGNEE_SLUGS),
  page: parseAsInteger.withDefault(1),
};
const URL_KEYS = { status: STATUS_PARAM, assignee: ASSIGNEE_PARAM, page: PAGE_PARAM };
const OFFLINE = "Không kết nối được máy chủ. Hãy thử lại.";

type Filters = { status: InquiryStatus | null; assignee: AssigneeFilter; query: string; page: number };

export function InquiryInbox({ initial, canExport }: { initial: InboxPage; canExport: boolean }) {
  const [params, setParams] = useQueryStates(PARAMS, { urlKeys: URL_KEYS, history: "replace", scroll: false });
  const status = statusFromSlug(params.status);
  const assignee = assigneeFromSlug(params.assignee);

  const [data, setData] = useState(initial);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [exporting, startExport] = useTransition();
  const latest = useRef(0);

  // Trang được dựng lại từ server (điều hướng tới hộp thư): lấy dữ liệu mới, bỏ từ khóa cũ.
  const [serverData, setServerData] = useState(initial);
  if (serverData !== initial) {
    setServerData(initial);
    setData(initial);
    setQuery("");
    setDraft("");
    setError(null);
  }

  function load(next: Filters) {
    const ticket = ++latest.current;
    setError(null);
    void setParams({
      status: next.status ? STATUS_SLUGS[next.status] : null,
      assignee: assigneeSlug(next.assignee),
      page: next.page > 1 ? next.page : null,
    });
    startTransition(async () => {
      try {
        const result = await searchInquiries(next);
        if (ticket !== latest.current) return;
        if (!result.ok) {
          setError(result.message);
          return;
        }
        setData(result.data);
        if (result.data.page !== next.page) void setParams({ page: result.data.page > 1 ? result.data.page : null });
      } catch {
        if (ticket === latest.current) setError(OFFLINE);
      }
    });
  }

  const current: Filters = { status, assignee, query, page: data.page };

  function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = draft.trim().slice(0, SEARCH_MAX_LENGTH);
    setQuery(next);
    load({ ...current, query: next, page: 1 });
  }

  function clearSearch() {
    setDraft("");
    setQuery("");
    load({ ...current, query: "", page: 1 });
  }

  function exportCsv() {
    startExport(async () => {
      try {
        const result = await exportInquiriesCsv({ status, assignee, query });
        if (!result.ok) {
          toast.add({ title: result.message, type: "error" });
          return;
        }
        download(result.data.fileName, result.data.csv);
        toast.add({ title: `Đã xuất ${result.data.count.toLocaleString("vi-VN")} yêu cầu.`, type: "success" });
      } catch {
        toast.add({ title: OFFLINE, type: "error" });
      }
    });
  }

  const allCount = INQUIRY_STATUSES.reduce((sum, s) => sum + data.counts[s], 0);
  const filtered = !!(status || assignee || query);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <SearchForm draft={draft} onDraft={setDraft} onSubmit={search} pending={pending} />
        {canExport && (
          <Button type="button" variant="outline" onClick={exportCsv} disabled={exporting}>
            {exporting ? <Spinner data-icon="inline-start" /> : <DownloadIcon data-icon="inline-start" />}
            Xuất CSV
          </Button>
        )}
      </div>

      {query && (
        <p className="-mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>
            Kết quả tìm cho <span className="font-medium text-foreground">{query}</span>
          </span>
          <Button type="button" variant="ghost" size="sm" onClick={clearSearch}>
            <XIcon data-icon="inline-start" />
            Xóa tìm kiếm
          </Button>
        </p>
      )}

      <div className="grid gap-3">
        <FilterGroup label="Trạng thái">
          <FilterButton active={!status} onClick={() => load({ ...current, status: null, page: 1 })}>
            Tất cả <Count n={allCount} />
          </FilterButton>
          {INQUIRY_STATUSES.map((s) => (
            <FilterButton key={s} active={status === s} onClick={() => load({ ...current, status: s, page: 1 })}>
              {INQUIRY_STATUS_LABELS[s]} <Count n={data.counts[s]} />
            </FilterButton>
          ))}
        </FilterGroup>
        <FilterGroup label="Phụ trách">
          <FilterButton active={!assignee} onClick={() => load({ ...current, assignee: null, page: 1 })}>
            Tất cả
          </FilterButton>
          {ASSIGNEE_SLUGS.map((slug) => {
            const value = assigneeFromSlug(slug);
            return (
              <FilterButton key={slug} active={assignee === value} onClick={() => load({ ...current, assignee: value, page: 1 })}>
                {ASSIGNEE_FILTER_LABELS[slug]}
              </FilterButton>
            );
          })}
        </FilterGroup>
      </div>

      {error && (
        <p role="alert" className="flex flex-wrap items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
          <Button type="button" variant="outline" size="sm" onClick={() => load(current)}>
            Thử lại
          </Button>
        </p>
      )}

      <p role="status" className="sr-only">
        {pending ? "Đang tải danh sách" : `${data.total.toLocaleString("vi-VN")} yêu cầu`}
      </p>

      <div aria-busy={pending || undefined} className={cn("transition-opacity", pending && "opacity-60")}>
        {data.rows.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <InboxIcon />
              </EmptyMedia>
              <EmptyTitle>{filtered ? "Không có yêu cầu nào khớp bộ lọc" : "Chưa có yêu cầu tư vấn nào"}</EmptyTitle>
              <EmptyDescription>
                {filtered ? "Thử bỏ bớt bộ lọc hoặc tìm bằng từ khóa khác." : "Yêu cầu khách gửi từ trang Tư vấn sẽ hiện ở đây."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <>
            <InboxTable rows={data.rows} />
            <InboxCards rows={data.rows} />
          </>
        )}
      </div>

      <Pagination
        page={data.page}
        pageCount={data.pageCount}
        total={data.total}
        disabled={pending}
        onPage={(page) => load({ ...current, page })}
      />
    </div>
  );
}

function SearchForm({ draft, onDraft, onSubmit, pending }: {
  draft: string;
  onDraft: (value: string) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  pending: boolean;
}) {
  const id = useId();
  return (
    // method="post": nếu bấm trước khi JavaScript chạy, từ khóa cũng không bị đưa lên URL.
    <form role="search" method="post" onSubmit={onSubmit} className="flex w-full max-w-md gap-2">
      <label htmlFor={id} className="sr-only">
        Tìm yêu cầu
      </label>
      <Input
        id={id}
        type="search"
        value={draft}
        onChange={(e) => onDraft(e.target.value)}
        maxLength={SEARCH_MAX_LENGTH}
        autoComplete="off"
        spellCheck={false}
        placeholder="Mã, tên, email hoặc số điện thoại"
        className="min-w-0 flex-1"
      />
      <Button type="submit" variant="secondary" disabled={pending}>
        <SearchIcon data-icon="inline-start" />
        Tìm
      </Button>
    </form>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span id={id} className="w-20 shrink-0 text-sm text-muted-foreground">
        {label}
      </span>
      <div role="group" aria-labelledby={id} className="flex flex-wrap gap-2">
        {children}
      </div>
    </div>
  );
}

function FilterButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(buttonVariants({ variant: active ? "default" : "outline", size: "sm" }), "rounded-full")}
    >
      {children}
    </button>
  );
}

function Count({ n }: { n: number }) {
  return <span className="tabular-nums opacity-70">{n.toLocaleString("vi-VN")}</span>;
}

function detailHref(row: InboxRow) {
  return `/admin/yeu-cau/${row.id}`;
}

function InboxTable({ rows }: { rows: InboxRow[] }) {
  return (
    <div className="hidden rounded-lg border bg-card md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Mã</TableHead>
            <TableHead>Khách hàng</TableHead>
            <TableHead>Chủ đề</TableHead>
            <TableHead className="text-right">Số khách</TableHead>
            <TableHead>Nhận lúc</TableHead>
            <TableHead>Trạng thái</TableHead>
            <TableHead className="pr-4">Phụ trách</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="pl-4 align-top">
                <Link href={detailHref(row)} className="font-medium tabular-nums underline-offset-4 hover:underline">
                  {row.reference}
                </Link>
                {row.emailFailed && <EmailFailedBadge className="mt-1 flex" />}
              </TableCell>
              <TableCell className="max-w-56 align-top whitespace-normal">
                <p className="truncate font-medium">{row.fullName}</p>
                <p className="truncate text-xs text-muted-foreground">{row.email ?? row.phone}</p>
              </TableCell>
              <TableCell className="max-w-64 align-top whitespace-normal">
                <p className="line-clamp-2">{row.subject}</p>
                <p className="text-xs text-muted-foreground">{INQUIRY_KIND_LABELS[row.kind]}</p>
              </TableCell>
              <TableCell className="text-right align-top tabular-nums">{row.partySize.toLocaleString("vi-VN")}</TableCell>
              <TableCell className="align-top tabular-nums text-muted-foreground">
                <time dateTime={new Date(row.createdAt).toISOString()}>{formatDateTime(new Date(row.createdAt))}</time>
              </TableCell>
              <TableCell className="align-top">
                <InquiryStatusBadge status={row.status} />
              </TableCell>
              <TableCell className="pr-4 align-top">
                {row.assigneeName ?? <span className="text-muted-foreground">Chưa giao</span>}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function InboxCards({ rows }: { rows: InboxRow[] }) {
  return (
    <ul className="grid gap-2 md:hidden">
      {rows.map((row) => (
        <li key={row.id} className="relative grid gap-1.5 rounded-lg border bg-card p-4 focus-within:ring-2 focus-within:ring-ring">
          <div className="flex items-center justify-between gap-2">
            <Link
              href={detailHref(row)}
              className="font-medium tabular-nums outline-none after:absolute after:inset-0 after:rounded-lg"
            >
              {row.reference}
            </Link>
            <InquiryStatusBadge status={row.status} />
          </div>
          <p className="truncate font-medium">{row.fullName}</p>
          <p className="line-clamp-2 text-sm">
            {row.subject} · {row.partySize.toLocaleString("vi-VN")} khách
          </p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <time dateTime={new Date(row.createdAt).toISOString()} className="tabular-nums">
              {formatDateTime(new Date(row.createdAt))}
            </time>
            <span aria-hidden="true">·</span>
            <span>{row.assigneeName ?? "Chưa giao"}</span>
            {row.emailFailed && <EmailFailedBadge />}
          </p>
        </li>
      ))}
    </ul>
  );
}

function EmailFailedBadge({ className }: { className?: string }) {
  return (
    <Badge variant="destructive" className={className}>
      Email chưa gửi được
    </Badge>
  );
}

function Pagination({ page, pageCount, total, disabled, onPage }: {
  page: number;
  pageCount: number;
  total: number;
  disabled: boolean;
  onPage: (page: number) => void;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Phân trang" className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">
        Trang {page}/{pageCount} · {total.toLocaleString("vi-VN")} yêu cầu
      </p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" disabled={disabled || page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeftIcon data-icon="inline-start" />
          Trang trước
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={disabled || page >= pageCount} onClick={() => onPage(page + 1)}>
          Trang sau
          <ChevronRightIcon data-icon="inline-end" />
        </Button>
      </div>
    </nav>
  );
}

function download(fileName: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
