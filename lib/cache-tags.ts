/**
 * Tag cache của dữ liệu công khai. Query công khai: `"use cache"` + `cacheLife("days")` +
 * `cacheTag(CACHE_TAGS.x)`. Action sửa dữ liệu: gọi `updateTag(CACHE_TAGS.x)` sau khi ghi.
 */
export const CACHE_TAGS = {
  tours: "tours",
  services: "services",
  posts: "posts",
  partners: "partners",
  site: "site",
} as const;
