import { handleSchedule } from "@vercel/schedules";
import { logSafely } from "@/modules/inquiries/lib/errors";
import { processDueEmails } from "@/modules/inquiries/lib/outbox";

const retryEmails = handleSchedule(async () => {
  try {
    await processDueEmails();
  } catch (error) {
    logSafely("lịch gửi lại email", error);
    throw error;
  }
});

/**
 * Vercel Schedules gọi route này mỗi 15 phút (`vercel.json`) để gửi lại email yêu cầu tư vấn còn chờ
 * hoặc lỗi (quá 2 phút, dưới 5 lần thử). Trên Vercel hàm là riêng tư, không có địa chỉ công khai.
 * Ở nơi khác `handleSchedule` không kiểm được người gọi nên route coi như không tồn tại.
 */
export async function POST(request: Request): Promise<Response> {
  if (!process.env.VERCEL) return new Response(null, { status: 404 });
  return retryEmails(request);
}
