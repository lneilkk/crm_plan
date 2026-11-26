-- F-17: 예약 캘린더 옆 '오늘 요약'에 보일 항목과 순서(관리자가 [편집] → [캘린더 요약]에서 바꾼다).
-- 기본값 = 첫 설치 값(src/lib/calendar/summary.ts INITIAL_CALENDAR_SUMMARY). 이미 있는 설정 행에도 이 기본값이 들어간다.
ALTER TABLE "clinic_setting"
  ADD COLUMN "calendar_summary" JSONB NOT NULL DEFAULT '["total", "arrived", "remaining", "noShow", "consultations"]';
