import { deleteService, moveService, setServiceStatus } from "@/modules/services/actions/service";
import { AdminEntityList } from "@/modules/site-content/components/admin-entity-list";
import type { AdminServiceRow } from "@/modules/services/queries/admin";
import { filterRows } from "@/modules/site-content/lib/filter-rows";
import type { StatusFilter } from "@/modules/site-content/components/admin-list-filter";

export function AdminServiceList({ rows, filter }: { rows: AdminServiceRow[]; filter: { q: string; status: StatusFilter } }) {
  const indexOf = new Map(rows.map((row, index) => [row.id, index]));
  const shown = filterRows(rows, filter, (row) => `${row.title} ${row.topic} ${row.slug}`);
  return (
    <AdminEntityList
      rows={shown.map((row) => ({
        id: row.id,
        title: row.title,
        details: [row.topic, `/dich-vu/${row.slug}`].filter(Boolean),
        image: row.image,
        status: row.status,
        updatedAt: row.updatedAt,
        index: indexOf.get(row.id) ?? 0,
      }))}
      total={rows.length}
      noun="dịch vụ"
      basePath="/admin/dich-vu"
      setStatus={setServiceStatus}
      remove={deleteService}
      move={moveService}
      emptyHint="Chưa có dịch vụ nào. Bấm Thêm dịch vụ để bắt đầu."
    />
  );
}
