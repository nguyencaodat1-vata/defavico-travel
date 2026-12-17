import { Body, Button, Container, Head, Heading, Html, Preview, Text } from "@react-email/components";
import { formatDateTime } from "@/modules/audit/lib/format";
import { INQUIRY_KIND_LABELS } from "@/modules/inquiries/lib/status";
import { DetailRows, EMAIL_COLORS, type InquiryEmailData, tripRows } from "./details";

/** Email báo bộ phận bán hàng. Trả lời email là trả lời thẳng cho khách (`replyTo`). */
export function SalesNotificationEmail({ data, adminUrl }: { data: InquiryEmailData; adminUrl: string }) {
  const identity = (value: string) => value;
  return (
    <Html lang="vi">
      <Head />
      <Preview>
        Yêu cầu mới {data.reference}: {data.subject}
      </Preview>
      <Body style={{ backgroundColor: EMAIL_COLORS.ground, fontFamily: "Arial, Helvetica, sans-serif", color: EMAIL_COLORS.text, margin: 0, padding: "24px 0" }}>
        <Container style={{ backgroundColor: EMAIL_COLORS.card, padding: "32px", maxWidth: "560px" }}>
          <Heading as="h1" style={{ fontSize: "22px", fontWeight: 600, color: EMAIL_COLORS.deep, margin: "0 0 8px" }}>
            Yêu cầu tư vấn mới {data.reference}
          </Heading>
          <Text style={{ fontSize: "14px", color: EMAIL_COLORS.muted, margin: "0 0 8px" }}>
            {INQUIRY_KIND_LABELS[data.kind]} · nhận lúc {formatDateTime(data.createdAt)} (giờ Paris)
          </Text>
          <DetailRows
            rows={[
              { label: "Khách hàng", value: data.fullName },
              { label: "Email", value: data.email ?? "Không để lại" },
              { label: "Số điện thoại", value: data.phone ?? "Không để lại" },
              ...tripRows(data, identity),
            ]}
          />
          <Button
            href={adminUrl}
            style={{ backgroundColor: EMAIL_COLORS.deep, color: "#ffffff", padding: "12px 20px", borderRadius: "4px", fontSize: "14px", fontWeight: 600 }}
          >
            Mở yêu cầu trong trang quản trị
          </Button>
          <Text style={{ fontSize: "13px", lineHeight: "1.5", color: EMAIL_COLORS.muted, marginTop: "24px" }}>
            {data.email ? "Trả lời email này để viết thẳng cho khách. " : ""}
            Cập nhật trạng thái trong trang quản trị để cả nhóm cùng theo dõi.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
