import { Body, Container, Head, Heading, Html, Preview, Text } from "@react-email/components";
import { formatIsoDate } from "@/modules/inquiries/lib/dates";
import { DetailRows, EMAIL_COLORS, type InquiryEmailData } from "./details";

/**
 * Email xác nhận gửi khách (chỉ khi khách để lại email). Địa chỉ chưa được xác minh nên email KHÔNG
 * chứa chữ tự do do người gửi nhập (tên, điểm đến, ghi chú): nếu có, ai cũng có thể mượn tên miền
 * của công ty để gửi nội dung tùy ý cho người khác. Không hứa thời gian phản hồi.
 */
export function CustomerConfirmationEmail({ data, office }: { data: InquiryEmailData; office: { email: string; phone: string } | null }) {
  return (
    <Html lang="vi">
      <Head />
      <Preview>Defavico Travel đã nhận yêu cầu {data.reference}</Preview>
      <Body style={{ backgroundColor: EMAIL_COLORS.ground, fontFamily: "Arial, Helvetica, sans-serif", color: EMAIL_COLORS.text, margin: 0, padding: "24px 0" }}>
        <Container style={{ backgroundColor: EMAIL_COLORS.card, padding: "32px", maxWidth: "560px" }}>
          <Heading as="h1" style={{ fontSize: "22px", fontWeight: 600, color: EMAIL_COLORS.deep, margin: "0 0 16px" }}>
            Đã nhận yêu cầu tư vấn
          </Heading>
          <Text style={{ fontSize: "15px", lineHeight: "1.6" }}>Xin chào,</Text>
          <Text style={{ fontSize: "15px", lineHeight: "1.6" }}>
            Defavico Travel đã nhận yêu cầu tư vấn của bạn. Mã yêu cầu của bạn là{" "}
            <strong style={{ color: EMAIL_COLORS.ink, letterSpacing: "0.04em" }}>{data.reference}</strong>. Hãy giữ mã này khi trao
            đổi với chúng tôi.
          </Text>
          <Text style={{ fontSize: "15px", lineHeight: "1.6" }}>
            Chuyên viên Defavico sẽ liên hệ với bạn qua email hoặc số điện thoại bạn đã để lại.
          </Text>
          <DetailRows
            rows={[
              { label: "Chủ đề", value: data.subject },
              { label: "Số khách", value: `${data.partySize.toLocaleString("vi-VN")} người` },
              { label: "Ngày đi dự kiến", value: data.departureDate ? formatIsoDate(data.departureDate) : "" },
              { label: "Ngày về dự kiến", value: data.returnDate ? formatIsoDate(data.returnDate) : "" },
            ]}
          />
          {office && (
            <Text style={{ fontSize: "14px", lineHeight: "1.6" }}>
              Cần bổ sung thông tin? Hãy trả lời email này hoặc gọi {office.phone}, nhớ ghi mã {data.reference}.
            </Text>
          )}
          <Text style={{ fontSize: "13px", lineHeight: "1.5", color: EMAIL_COLORS.muted, marginTop: "24px" }}>
            Nếu bạn không gửi yêu cầu này, hãy bỏ qua email. Thông tin chỉ dùng để tư vấn chuyến đi bạn hỏi.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
