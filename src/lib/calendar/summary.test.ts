import { describe, expect, it } from "vitest";
import { PERMISSION_NAMES } from "@/lib/auth/permissions";
import { CALENDAR_SUMMARY_ITEMS, CALENDAR_SUMMARY_KEYS, INITIAL_CALENDAR_SUMMARY, normalizeSummaryKeys, summaryValue, type SummarySource } from "./summary";

const SOURCE: SummarySource = {
  board: { total: 10, arrived: 4, waiting: 3, unconfirmed: 1, noShow: 1, sameDayCanceled: 1, late: 2 },
  rows: [
    { status: "ARRIVED", isNew: true, channel: "WALK_IN" },
    { status: "IN_TREATMENT", isNew: false, channel: "PHONE" },
    { status: "IN_TREATMENT", isNew: true, channel: "PHONE" },
    { status: "BOOKED", isNew: true, channel: "PHONE" },
    { status: "CANCELED_ADVANCE", isNew: true, channel: "WALK_IN" }, // 세지 않는다
  ],
  consult: { count: 5, converted: 2 },
};

describe("캘린더 오늘 요약 (F-17)", () => {
  it("항목마다 있는 권한을 가리키고, 첫 설치 값은 아는 항목", () => {
    for (const key of CALENDAR_SUMMARY_KEYS) expect(PERMISSION_NAMES).toContain(CALENDAR_SUMMARY_ITEMS[key].permission);
    expect(normalizeSummaryKeys([...INITIAL_CALENDAR_SUMMARY])).toEqual(INITIAL_CALENDAR_SUMMARY);
    expect(CALENDAR_SUMMARY_ITEMS.consultations.permission).toBe("consult.read");
  });

  it("숫자: 잔여 = 대기 + 미확인, 진료중·신환·워크인은 사전취소·예약변경을 빼고 센다", () => {
    const values = Object.fromEntries(CALENDAR_SUMMARY_KEYS.map((key) => [key, summaryValue(key, SOURCE)]));
    expect(values).toEqual({
      total: 10, arrived: 4, remaining: 4, unconfirmed: 1, noShow: 1, sameDayCanceled: 1, late: 2,
      inTreatment: 2, newPatients: 3, walkIn: 1, consultations: 5, converted: 2,
    });
    expect(summaryValue("consultations", { ...SOURCE, consult: null })).toBeNull();
  });

  it("저장 값 정리: 모르는 항목·겹침은 빼고 순서는 그대로, 배열이 아니면 첫 설치 값", () => {
    expect(normalizeSummaryKeys(["noShow", "x", "total", "noShow", 3])).toEqual(["noShow", "total"]);
    expect(normalizeSummaryKeys(null)).toEqual(INITIAL_CALENDAR_SUMMARY);
    expect(normalizeSummaryKeys([])).toEqual([]);
  });
});
