/**
 * F-17 — 예약 캘린더 옆 '오늘 요약'. 숫자만(환자 정보 없음), 항목·순서는 병원 설정이고 관리자가 바꾼다.
 * 권한이 없는 항목(상담 숫자)은 서버가 보내지 않는다.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { GET as boardRoute } from "@/app/api/board/route";
import { GET as summaryRoute } from "@/app/api/calendar/summary/route";
import { PUT as summarySettingsRoute } from "@/app/api/settings/calendar-summary/route";
import { GET as settingsRoute } from "@/app/api/settings/route";
import { INITIAL_CALENDAR_SUMMARY } from "@/lib/calendar/summary";
import { DEFAULT_CLINIC_SETTINGS } from "@/lib/domain/clinic";
import { kstDateKey, kstDateTime } from "@/lib/time/kst";
import { callRoute, loginAs } from "./helpers/api";
import { createAppointment, db, resetDb } from "./helpers";

beforeEach(async () => {
  await resetDb();
  // calendar_summary를 주지 않는다 — DB 기본값(첫 설치 값)이 들어가야 한다
  await db.clinicSetting.create({
    data: {
      id: 1,
      lateToleranceMin: DEFAULT_CLINIC_SETTINGS.lateToleranceMin,
      noShowGraceMin: DEFAULT_CLINIC_SETTINGS.noShowGraceMin,
      businessHours: DEFAULT_CLINIC_SETTINGS.businessHours,
      chairs: DEFAULT_CLINIC_SETTINGS.chairs,
      treatmentItems: DEFAULT_CLINIC_SETTINGS.treatmentItems,
      treatmentItemMeta: DEFAULT_CLINIC_SETTINGS.treatmentItemMeta,
    },
  });
});

const TODAY = kstDateKey(new Date());
const summary = (cookie: string) => callRoute(summaryRoute, { url: "/api/calendar/summary", cookie });
const put = (cookie: string, items: unknown) => callRoute(summarySettingsRoute, { method: "PUT", url: "/api/settings/calendar-summary", cookie, body: { items } });
type Item = { key: string; label: string; value: number };

async function today() {
  // 오늘(한국 시간) 23시대에 예약 몇 건 — 체어를 달리해 겹치지 않게
  await createAppointment({ chair: "C1", startAt: kstDateTime(TODAY, "23:00"), status: "ARRIVED", channel: "WALK_IN" });
  await createAppointment({ chair: "C2", startAt: kstDateTime(TODAY, "23:00"), status: "NO_SHOW" });
  await createAppointment({ chair: "C3", startAt: kstDateTime(TODAY, "23:00"), status: "BOOKED" });
  await createAppointment({ chair: "C4", startAt: kstDateTime(TODAY, "23:00"), status: "CANCELED_ADVANCE" });
}

describe("GET /api/calendar/summary", () => {
  it("첫 설치 값 항목을 설정 순서로, 숫자는 내원 보드 요약과 같다", async () => {
    await today();
    const admin = await loginAs("ADMIN");
    const res = await summary(admin.cookie);
    expect(res.status).toBe(200);
    expect(res.json.date).toBe(TODAY);
    const items = res.json.items as Item[];
    expect(items.map((i) => i.key)).toEqual([...INITIAL_CALENDAR_SUMMARY]);
    const board = (await callRoute(boardRoute, { url: "/api/board", cookie: admin.cookie })).json.summary;
    const value = (key: string) => items.find((i) => i.key === key)!.value;
    expect(value("total")).toBe(board.total);
    expect(value("arrived")).toBe(board.arrived);
    expect(value("remaining")).toBe(board.waiting + board.unconfirmed);
    expect(value("noShow")).toBe(board.noShow);
    expect(value("consultations")).toBe(0);
    expect([value("total"), value("arrived"), value("noShow")]).toEqual([3, 1, 1]); // 사전취소는 빠진다
    // 숫자만 — 이름·전화·환자 id 없음
    expect(JSON.stringify(res.json)).not.toMatch(/patient|name|phone/i);
  });

  it("상담 보기 권한이 없는 프론트에게는 상담 항목을 보내지 않는다", async () => {
    const front = await loginAs("FRONT");
    const items = (await summary(front.cookie)).json.items as Item[];
    expect(items.map((i) => i.key)).toEqual(["total", "arrived", "remaining", "noShow"]);
  });
});

describe("PUT /api/settings/calendar-summary", () => {
  it("관리자가 항목·순서를 바꾸면 다음 요청부터 그대로 보이고 감사 로그에 남는다. 다른 직무는 403", async () => {
    await today();
    const front = await loginAs("FRONT");
    expect((await put(front.cookie, ["walkIn"])).status).toBe(403);
    const admin = await loginAs("ADMIN");
    const res = await put(admin.cookie, ["walkIn", "total", "newPatients"]);
    expect(res.status).toBe(200);
    const items = (await summary(front.cookie)).json.items as Item[];
    expect(items.map((i) => [i.key, i.value])).toEqual([["walkIn", 1], ["total", 3], ["newPatients", expect.any(Number)]]);
    expect((await callRoute(settingsRoute, { url: "/api/settings", cookie: front.cookie })).json.calendarSummary).toEqual(["walkIn", "total", "newPatients"]);
    expect(await db.auditLog.findFirst({ where: { action: "SETTINGS_CALENDAR_SUMMARY_UPDATE", result: "SUCCESS" } })).toMatchObject({ staffId: admin.staff.id });
    // 빈 목록도 된다(요약을 안 보이게)
    expect((await put(admin.cookie, [])).status).toBe(200);
    expect((await summary(front.cookie)).json.items).toEqual([]);
  });

  it("모르는 항목·겹친 항목은 400", async () => {
    const admin = await loginAs("ADMIN");
    expect((await put(admin.cookie, ["patientNames"])).status).toBe(400);
    expect((await put(admin.cookie, ["total", "total"])).status).toBe(400);
    expect((await put(admin.cookie, "total")).status).toBe(400);
  });
});
