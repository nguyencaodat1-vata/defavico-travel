import { deletePartner, movePartner, setPartnerStatus } from "@/modules/partners/actions/partner";
import type { AdminPartnerRow } from "@/modules/partners/queries/admin";
import { AdminEntityList } from "@/modules/site-content/components/admin-entity-list";
import type { StatusFilter } from "@/modules/site-content/components/admin-list-filter";
import { filterRows } from "@/modules/site-content/lib/filter-rows";

export function AdminPartnerList({ rows, filter }: { rows: AdminPartnerRow[]; filter: { q: string; status: StatusFilter } }) {
  const indexOf = new Map(rows.map((row, index) => [row.id, index]));
  const shown = filterRows(rows, filter, (row) => `${row.name} ${row.url}`);
  return (
    <AdminEntityList
      rows={shown.map((row) => ({
        id: row.id,
        title: row.name,
        details: [row.url.replace(/^https:\/\//, "")].filter(Boolean),
        image: row.logo,
        status: row.status,
        updatedAt: row.updatedAt,
        index: indexOf.get(row.id) ?? 0,
      }))}
      total={rows.length}
      noun="đối tác"
      basePath="/admin/doi-tac"
      setStatus={setPartnerStatus}
      remove={deletePartner}
      move={movePartner}
      emptyHint="Chưa có đối tác nào. Bấm Thêm đối tác để bắt đầu."
    />
  );
}
