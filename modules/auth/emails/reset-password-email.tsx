import { Body, Button, Container, Head, Heading, Html, Preview, Text } from "@react-email/components";

/**
 * Email đặt mật khẩu: dùng cho cả nhân viên mới (`invite`) và nhân viên quên mật khẩu (`reset`).
 * `validity` là thời hạn liên kết viết bằng chữ, ví dụ "1 giờ".
 */
export function ResetPasswordEmail({
  name,
  url,
  kind = "reset",
  validity = "1 giờ",
}: {
  name: string;
  url: string;
  kind?: "invite" | "reset";
  validity?: string;
}) {
  const invite = kind === "invite";
  return (
    <Html lang="vi">
      <Head />
      <Preview>
        {invite ? "Tài khoản quản trị Defavico Travel của bạn đã được tạo" : "Đặt lại mật khẩu quản trị Defavico Travel"}
      </Preview>
      <Body style={{ backgroundColor: "#faf8f2", fontFamily: "Arial, sans-serif", color: "#30484f" }}>
        <Container style={{ backgroundColor: "#ffffff", padding: "32px", maxWidth: "520px" }}>
          <Heading as="h1" style={{ fontSize: "22px", color: "#123942" }}>
            {invite ? "Chào mừng đến trang quản trị" : "Đặt mật khẩu quản trị"}
          </Heading>
          <Text>Chào {name},</Text>
          <Text>
            {invite
              ? "Tài khoản quản trị Defavico Travel của bạn đã được tạo. Bấm nút bên dưới để đặt mật khẩu và đăng nhập."
              : "Bấm nút bên dưới để đặt mật khẩu đăng nhập trang quản trị."}{" "}
            Liên kết có hiệu lực trong {validity}.
          </Text>
          <Button
            href={url}
            style={{ backgroundColor: "#123942", color: "#ffffff", padding: "12px 20px", borderRadius: "4px" }}
          >
            Đặt mật khẩu
          </Button>
          <Text style={{ fontSize: "13px", color: "#62716e" }}>
            {invite
              ? "Nếu bạn không chờ email này, hãy bỏ qua nó."
              : "Nếu bạn không yêu cầu, hãy bỏ qua email này. Mật khẩu hiện tại không thay đổi."}
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
