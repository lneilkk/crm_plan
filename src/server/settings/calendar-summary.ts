import "server-only";

import { CALENDAR_SUMMARY_ITEMS, type CalendarSummaryKey, normalizeSummaryKeys, summaryValue } from "@/lib/calendar/summary";
import type { Permission } from "@/lib/auth/permissions";
import { kstDateKey } from "@/lib/time/kst";
import { ApiError } from "@/server/api/errors";
import { getBoard } from "@/server/board/query";
import { consultationStats } from "@/server/consult/service";
import { db, type DbClient } from "@/server/db";

/**
 * 예약 캘린더 옆 '오늘 요약' (F-17) — 항목 설정(clinic_setting.calendar_summary)과 숫자 계산.
 * 숫자는 내원 보드와 같은 계산(getBoard 요약)과 상담 통계를 쓴다. 환자 정보는 돌려주지 않는다.
 */
export async function getCalendarSummaryKeys(client: Pick<DbClient, "clinicSetting"> = db): Promise<CalendarSummaryKey[]> {
  const row = await client.clinicSetting.findUnique({ where: { id: 1 }, select: { calendarSummary: true } });
  return normalizeSummaryKeys(row ? row.calendarSummary : undefined);
}

export async function saveCalendarSummaryKeys(client: DbClient, keys: CalendarSummaryKey[], actorId: string): Promise<CalendarSummaryKey[]> {
  const value = [...new Set(keys)];
  const updated = await client.clinicSetting.updateMany({ where: { id: 1 }, data: { calendarSummary: value, updatedById: actorId } });
  if (updated.count !== 1) throw new ApiError(500, "SETTINGS_MISSING", "병원 설정이 없습니다. npm run db:seed");
  return value;
}

export type CalendarSummaryItem = { key: CalendarSummaryKey; label: string; hint: string; value: number };

/** 오늘 요약 — 설정한 항목 중 보는 사람이 권한을 가진 것만, 설정 순서대로 */
export async function getCalendarSummary(client: DbClient, viewer: { permissions: readonly Permission[] }, now: Date) {
  const date = kstDateKey(now);
  const keys = (await getCalendarSummaryKeys(client)).filter((key) => viewer.permissions.includes(CALENDAR_SUMMARY_ITEMS[key].permission));
  const needsConsult = keys.some((key) => CALENDAR_SUMMARY_ITEMS[key].permission === "consult.read");
  const [board, consult] = await Promise.all([getBoard(date, now), needsConsult ? consultationStats(client, date, date) : null]);
  const source = {
    board: board.summary,
    rows: board.items,
    consult: consult ? { count: consult.total.count, converted: consult.total.SURGERY } : null,
  };
  const items: CalendarSummaryItem[] = keys.flatMap((key) => {
    const value = summaryValue(key, source);
    return value === null ? [] : [{ key, label: CALENDAR_SUMMARY_ITEMS[key].label, hint: CALENDAR_SUMMARY_ITEMS[key].hint, value }];
  });
  return { date, items };
}
