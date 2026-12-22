import { defineRoute } from "@/server/api/define-route";
import { getCalendarSummary } from "@/server/settings/calendar-summary";

/**
 * 예약 캘린더 옆 '오늘 요약' — F-17. 오늘(한국 시간) 숫자만 돌려주고 환자 정보는 없어 감사 행은 남기지 않는다
 * (캘린더가 30초마다 부른다). 항목은 병원 설정 순서, 보는 사람에게 권한이 있는 항목만(상담 숫자는 상담 보기 권한).
 */
export const GET = defineRoute({
  permission: "appointment.read",
  audit: "none",
  handler: async (ctx) => getCalendarSummary(ctx.db, ctx.staff, ctx.now),
});
