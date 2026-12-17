import { Column, Row, Section, Text } from "@react-email/components";
import type { InquiryKind } from "@/lib/db/schemas/inquiry.schema";
import { formatIsoDate } from "@/modules/inquiries/lib/dates";

/** Dữ liệu một yêu cầu dùng cho email. */
export type InquiryEmailData = {
  id: string;
  reference: string;
  kind: InquiryKind;
  subject: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  partySize: number;
  destination: string;
  departureDate: string | null;
  returnDate: string | null;
  notes: string;
  createdAt: Date;
};

export const EMAIL_COLORS = { ground: "#faf8f2", card: "#ffffff", ink: "#162f3a", text: "#30484f", muted: "#5f6b6c", line: "#e1e0d6", deep: "#123942" };

/**
 * Chữ khách nhập chỉ là chữ: React đã thoát HTML; ngoài ra chèn ký tự rộng 0 sau `.`, `@`, `:` để
 * ứng dụng email không tự biến địa chỉ web hay email trong đó thành liên kết bấm được.
 */
export function defuseLinks(text: string): string {
  return text.replace(/([.@:/])(?=\S)/g, "$1​");
}

type Row = { label: string; value: string };

/** Bảng "nhãn: giá trị", bỏ các dòng trống. */
export function DetailRows({ rows }: { rows: Row[] }) {
  return (
    <Section style={{ borderTop: `1px solid ${EMAIL_COLORS.line}`, margin: "20px 0" }}>
      {rows
        .filter((row) => row.value.trim() !== "")
        .map((row) => (
          <Row key={row.label} style={{ borderBottom: `1px solid ${EMAIL_COLORS.line}` }}>
            <Column style={{ width: "34%", verticalAlign: "top", padding: "10px 12px 10px 0" }}>
              <Text style={{ margin: 0, fontSize: "13px", color: EMAIL_COLORS.muted }}>{row.label}</Text>
            </Column>
            <Column style={{ verticalAlign: "top", padding: "10px 0" }}>
              <Text style={{ margin: 0, fontSize: "15px", color: EMAIL_COLORS.ink, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                {row.value}
              </Text>
            </Column>
          </Row>
        ))}
    </Section>
  );
}

/** Các dòng mô tả chuyến đi, chung cho email khách và email bán hàng. */
export function tripRows(data: InquiryEmailData, text: (value: string) => string): Row[] {
  return [
    { label: "Chủ đề", value: data.subject },
    { label: "Số khách", value: `${data.partySize.toLocaleString("vi-VN")} người` },
    { label: "Điểm đến mong muốn", value: text(data.destination) },
    { label: "Ngày đi dự kiến", value: data.departureDate ? formatIsoDate(data.departureDate) : "" },
    { label: "Ngày về dự kiến", value: data.returnDate ? formatIsoDate(data.returnDate) : "" },
    { label: "Nhu cầu khác", value: text(data.notes) },
  ];
}
