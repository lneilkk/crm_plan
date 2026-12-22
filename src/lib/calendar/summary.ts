import type { Permission } from "@/lib/auth/permissions";

/**
 * 예약 캘린더 옆 '오늘 요약' — F-17. 오늘(한국 시간) 숫자만 보여 준다(환자 정보 없음).
 * 어떤 항목을 어떤 순서로 보일지는 병원 설정(clinic_setting.calendar_summary)이고 관리자가 [편집] → [캘린더 요약]에서 정한다.
 * 항목마다 필요한 권한이 있고, 권한이 없는 사람에게는 그 항목을 서버가 보내지 않는다(상담 숫자는 상담 보기 권한).
 */
export const CALENDAR_SUMMARY_ITEMS = {
  total: { label: "오늘 예약", hint: "사전취소·예약변경 제외", permission: "appointment.read" },
  arrived: { label: "내원", hint: "지각내원 포함, 진료중·귀가까지", permission: "appointment.read" },
  remaining: { label: "잔여", hint: "아직 오지 않은 예약(미확인 포함)", permission: "appointment.read" },
  unconfirmed: { label: "미확인", hint: "예약 시각이 지났는데 결과가 없는 예약", permission: "appointment.read" },
  noShow: { label: "노쇼", hint: "연락 없이 오지 않음", permission: "appointment.read" },
  sameDayCanceled: { label: "당일취소", hint: "당일 취소 연락", permission: "appointment.read" },
  late: { label: "지각", hint: "허용시간을 넘겨 내원", permission: "appointment.read" },
  inTreatment: { label: "진료중", hint: "지금 진료 중인 고객", permission: "appointment.read" },
  newPatients: { label: "신환", hint: "오늘 예약 중 신환", permission: "appointment.read" },
  walkIn: { label: "워크인", hint: "예약 없이 온 고객", permission: "appointment.read" },
  consultations: { label: "상담", hint: "오늘 상담 기록", permission: "consult.read" },
  converted: { label: "수술예약 전환", hint: "오늘 상담 중 수술예약", permission: "consult.read" },
} as const satisfies Record<string, { label: string; hint: string; permission: Permission }>;

export type CalendarSummaryKey = keyof typeof CALENDAR_SUMMARY_ITEMS;

export const CALENDAR_SUMMARY_KEYS = Object.keys(CALENDAR_SUMMARY_ITEMS) as CalendarSummaryKey[];

/** 첫 설치 값 — 마이그레이션 20261126000000_calendar_summary의 기본값과 같다 */
export const INITIAL_CALENDAR_SUMMARY: readonly CalendarSummaryKey[] = ["total", "arrived", "remaining", "noShow", "consultations"];

export function isCalendarSummaryKey(value: unknown): value is CalendarSummaryKey {
  return typeof value === "string" && Object.hasOwn(CALENDAR_SUMMARY_ITEMS, value);
}

/** DB 값 정리: 아는 항목만, 겹침 없이, 저장된 순서. 배열이 아니면 첫 설치 값 */
export function normalizeSummaryKeys(value: unknown): CalendarSummaryKey[] {
  if (!Array.isArray(value)) return [...INITIAL_CALENDAR_SUMMARY];
  return [...new Set(value.filter(isCalendarSummaryKey))];
}

/** 숫자를 셀 재료 — 오늘 내원 보드 요약·행과 상담 수 */
export type SummarySource = {
  board: { total: number; arrived: number; waiting: number; unconfirmed: number; noShow: number; sameDayCanceled: number; late: number };
  rows: readonly { status: string; isNew: boolean; channel: string }[];
  consult: { count: number; converted: number } | null;
};

const COUNTED_OUT = new Set(["CANCELED_ADVANCE", "RESCHEDULED"]);

export function summaryValue(key: CalendarSummaryKey, source: SummarySource): number | null {
  const { board, rows, consult } = source;
  const counted = rows.filter((row) => !COUNTED_OUT.has(row.status));
  switch (key) {
    case "total":
      return board.total;
    case "arrived":
      return board.arrived;
    case "remaining":
      return board.waiting + board.unconfirmed;
    case "unconfirmed":
      return board.unconfirmed;
    case "noShow":
      return board.noShow;
    case "sameDayCanceled":
      return board.sameDayCanceled;
    case "late":
      return board.late;
    case "inTreatment":
      return counted.filter((row) => row.status === "IN_TREATMENT").length;
    case "newPatients":
      return counted.filter((row) => row.isNew).length;
    case "walkIn":
      return counted.filter((row) => row.channel === "WALK_IN").length;
    case "consultations":
      return consult?.count ?? null;
    case "converted":
      return consult?.converted ?? null;
  }
}
