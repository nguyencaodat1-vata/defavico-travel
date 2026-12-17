/** Đổi chỗ một phần tử với phần tử kề nó. `null` nếu không có chỗ để đi (đầu hoặc cuối danh sách). */
export function moveId(ids: readonly string[], id: string, direction: "up" | "down"): string[] | null {
  const from = ids.indexOf(id);
  const to = direction === "up" ? from - 1 : from + 1;
  if (from === -1 || to < 0 || to >= ids.length) return null;
  const next = [...ids];
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next;
}
