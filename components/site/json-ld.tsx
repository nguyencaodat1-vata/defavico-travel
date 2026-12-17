/** Dữ liệu cấu trúc schema.org. Escape `<` để nội dung nhân viên nhập không đóng được thẻ script. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
  );
}
