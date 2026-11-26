"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { apiFetch, ApiRequestError } from "@/lib/auth/api-client";
import { CALENDAR_SUMMARY_ITEMS, CALENDAR_SUMMARY_KEYS, type CalendarSummaryKey, normalizeSummaryKeys } from "@/lib/calendar/summary";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { moveItem } from "@/lib/list";
import { CALENDAR_SUMMARY_QUERY_KEY } from "@/components/calendar/today-summary";
import { SETTINGS_QUERY_KEY, useClinicSettings } from "@/components/shared/queries";
import { Button, Card, CardTitle, FieldError, Spinner } from "@/components/ui";
import { OrderButtons, RemoveButton } from "./list-controls";

/**
 * [편집] → [캘린더 요약] — F-17. 예약 캘린더 옆 '오늘 요약'에 보일 항목과 순서를 정한다(병원 설정, 모든 직원 공통).
 * 상담 숫자처럼 권한이 필요한 항목은 그 권한이 있는 직원에게만 보인다.
 */
export function CalendarSummaryEditor({ onSaved }: { onSaved: (message: string) => void }) {
  const settings = useClinicSettings();
  if (!settings.data) return <Spinner showLabel />;
  const saved = normalizeSummaryKeys(settings.data.calendarSummary);
  return <Form key={saved.join(",")} saved={saved} onSaved={onSaved} />;
}

function Form({ saved, onSaved }: { saved: CalendarSummaryKey[]; onSaved: (message: string) => void }) {
  const queryClient = useQueryClient();
  const [shown, setShown] = useState<CalendarSummaryKey[]>(saved);
  const hidden = CALENDAR_SUMMARY_KEYS.filter((key) => !shown.includes(key));
  const changed = shown.join(",") !== saved.join(",");
  const save = useMutation({
    mutationFn: () => apiFetch("/api/settings/calendar-summary", { method: "PUT", body: { items: shown } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEY });
      await queryClient.invalidateQueries({ queryKey: CALENDAR_SUMMARY_QUERY_KEY });
      onSaved("캘린더 요약을 저장했습니다.");
    },
  });
  const note = (key: CalendarSummaryKey) => {
    const item = CALENDAR_SUMMARY_ITEMS[key];
    return item.permission === "appointment.read" ? item.hint : `${item.hint} · ${PERMISSIONS[item.permission]} 권한이 있는 직원에게만`;
  };
  return (
    <Card className="p-3">
      <CardTitle>캘린더 요약</CardTitle>
      <p className="mb-2 text-sm text-slate-600">예약 캘린더 옆 &lsquo;오늘 요약&rsquo;에 보일 숫자와 순서입니다. 모든 직원에게 같게 보이고, 숫자는 30초마다 새로 읽습니다.</p>
      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-label="보이는 항목">
          <h3 className="mb-1 font-semibold text-slate-800">보이는 항목 ({shown.length})</h3>
          {shown.length === 0 && <p className="text-slate-500">없음 — 캘린더 옆 요약이 보이지 않습니다.</p>}
          <ol className="flex flex-col gap-1">
            {shown.map((key, index) => (
              <li key={key} className="flex items-center gap-1">
                <span className="w-5 text-right text-xs text-slate-500">{index + 1}</span>
                <OrderButtons name={CALENDAR_SUMMARY_ITEMS[key].label} index={index} count={shown.length} onMove={(i, d) => setShown((list) => moveItem(list, i, d))} />
                <span className="w-28 font-semibold">{CALENDAR_SUMMARY_ITEMS[key].label}</span>
                <span className="flex-1 text-xs text-slate-500">{note(key)}</span>
                <RemoveButton name={CALENDAR_SUMMARY_ITEMS[key].label} text="빼기" onRemove={() => setShown((list) => list.filter((k) => k !== key))} />
              </li>
            ))}
          </ol>
        </section>
        <section aria-label="더할 수 있는 항목">
          <h3 className="mb-1 font-semibold text-slate-800">더할 수 있는 항목</h3>
          {hidden.length === 0 && <p className="text-slate-500">모두 보이고 있습니다.</p>}
          <ul className="flex flex-col gap-1">
            {hidden.map((key) => (
              <li key={key} className="flex items-center gap-2">
                <Button variant="secondary" className="px-2" aria-label={`${CALENDAR_SUMMARY_ITEMS[key].label} 더하기`} onClick={() => setShown((list) => [...list, key])}>
                  + {CALENDAR_SUMMARY_ITEMS[key].label}
                </Button>
                <span className="text-xs text-slate-500">{note(key)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <Button disabled={!changed || save.isPending} onClick={() => save.mutate()}>
          {save.isPending ? "저장 중…" : "캘린더 요약 저장"}
        </Button>
        <Button variant="ghost" disabled={!changed || save.isPending} onClick={() => setShown(saved)}>
          되돌리기
        </Button>
        {save.isError && <FieldError>{save.error instanceof ApiRequestError ? save.error.message : "저장하지 못했습니다."}</FieldError>}
      </div>
    </Card>
  );
}
