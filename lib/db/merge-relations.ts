/**
 * Gộp nhiều relations part (`defineRelationsPart`) thành một cấu hình relations cho `drizzle()`.
 *
 * Vì sao không spread thường `{ ...a, ...b }`: một bảng có thể nhận relation từ nhiều file schema
 * (ví dụ `persons.memberships` ở persons.schema.ts, `persons.ownerships` ở vehicles.schema.ts,
 * `persons.documents` ở documents.schema.ts) do các file sau import file trước chứ không có
 * chiều ngược lại (tránh import vòng). Spread sẽ để part sau ghi đè toàn bộ relation của bảng đó.
 * Hàm này gộp `relations` theo từng bảng và ném lỗi nếu hai part khai báo trùng tên relation.
 */

/** Cấu hình relation của một bảng như `defineRelationsPart` trả về. */
type PartEntry = {
  table: unknown;
  name: string;
  relations: Record<string, unknown>;
};

/** Gộp hai entry cùng bảng: giữ `table`/`name`, giao (intersection) hai tập relation. */
type MergeEntry<A, B> = A extends {
  table: infer TTable;
  name: infer TName;
  relations: infer RA;
}
  ? B extends { relations: infer RB }
    ? { table: TTable; name: TName; relations: RA & RB }
    : A
  : B;

/** Gộp hai part theo key bảng. */
type MergeTwo<A, B> = {
  [K in keyof A | keyof B]: K extends keyof A
    ? K extends keyof B
      ? MergeEntry<A[K], B[K]>
      : A[K]
    : K extends keyof B
      ? B[K]
      : never;
};

/** Kiểu kết quả khi gộp lần lượt mọi part trong tuple. */
export type MergeRelationParts<T extends readonly unknown[]> = T extends readonly [
  infer Head,
  ...infer Rest,
]
  ? MergeTwo<Head, MergeRelationParts<Rest>>
  : Record<never, never>;

/**
 * Gộp các relations part theo từng bảng.
 *
 * @throws Error khi hai part khai báo cùng một tên relation cho cùng một bảng, hoặc cùng key
 *   bảng nhưng trỏ tới hai đối tượng bảng khác nhau.
 */
export function mergeRelationParts<
  const T extends readonly Record<string, PartEntry>[],
>(...parts: T): MergeRelationParts<T> {
  const merged: Record<string, PartEntry> = {};
  for (const part of parts) {
    for (const [tableKey, entry] of Object.entries(part)) {
      const existing = merged[tableKey];
      if (!existing) {
        merged[tableKey] = { ...entry, relations: { ...entry.relations } };
        continue;
      }
      if (existing.table !== entry.table) {
        throw new Error(
          `Relations part khai báo key "${tableKey}" cho hai bảng khác nhau`,
        );
      }
      for (const [relationName, relation] of Object.entries(entry.relations)) {
        if (relationName in existing.relations) {
          throw new Error(
            `Trùng relation "${tableKey}.${relationName}" giữa các relations part`,
          );
        }
        existing.relations[relationName] = relation;
      }
    }
  }
  return merged as MergeRelationParts<T>;
}
