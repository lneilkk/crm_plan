"use client";

import { useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { apiFetch } from "@/lib/auth/api-client";
import { formatKstTime } from "@/lib/time/kst";
import { Button, cn } from "@/components/ui";

export const CALENDAR_SUMMARY_QUERY_KEY = ["calendar-summary"] as const;

type Summary = { date: string; items: { key: string; label: string; hint: string; value: number }[] };

/** 숫자 색 — 주의가 필요한 항목만 눈에 띄게 */
const TONE: Record<string, string> = {
  noShow: "text-red-700",
  unconfirmed: "text-orange-700",
  sameDayCanceled: "text-red-700",
  arrived: "text-green-800",
};

// 접기·펴기는 이 브라우저에만 기억한다(보이는 항목은 관리자가 [편집] → [캘린더 요약]에서 정한다)
const OPEN_KEY = "crm.calendar.todaySummary.open";
let memoryOpen: string | null = null;
const listeners = new Set<() => void>();
function readOpen(): string | null {
  try {
    return window.localStorage.getItem(OPEN_KEY) ?? memoryOpen;
  } catch {
    return memoryOpen;
  }
}
function writeOpen(open: boolean) {
  memoryOpen = open ? "1" : "0";
  try {
    window.localStorage.setItem(OPEN_KEY, memoryOpen);
  } catch {
    // 저장할 수 없으면 이 화면에서만 기억한다
  }
  for (const listener of listeners) listener();
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * 예약 캘린더 옆 '오늘 요약' — F-17. 오늘(한국 시간) 내원·노쇼·잔여·상담 등 숫자만(GET /api/calendar/summary, 30초마다).
 * 항목과 순서는 관리자가 [편집] → [캘린더 요약]에서 정하고, 권한이 없는 항목은 서버가 보내지 않는다. 항목이 없으면 그리지 않는다.
 */
export function TodaySummary() {
  const open = useSyncExternalStore(subscribe, readOpen, () => "1") !== "0";
  const summary = useQuery({
    queryKey: CALENDAR_SUMMARY_QUERY_KEY,
    queryFn: () => apiFetch<Summary>("/api/calendar/summary"),
    refetchInterval: 30_000,
    staleTime: 0,
  });
  if (!summary.data || summary.data.items.length === 0) return null;
  if (!open) {
    return (
      <Button variant="secondary" className="self-start px-2 text-sm" aria-expanded={false} onClick={() => writeOpen(true)}>
        오늘 요약 ◂
      </Button>
    );
  }
  return (
    <aside aria-label="오늘 요약" className="flex w-full shrink-0 flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 lg:sticky lg:top-20 lg:w-44">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-slate-900">오늘 요약</h2>
        <Button variant="ghost" className="min-h-8 px-2 text-sm" aria-expanded onClick={() => writeOpen(false)}>
          접기 ▸
        </Button>
      </div>
      <dl className="grid grid-cols-3 gap-2 lg:grid-cols-1">
        {summary.data.items.map((item) => (
          <div key={item.key} title={item.hint} className="flex items-baseline justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
            <dt className="text-sm font-semibold text-slate-700">{item.label}</dt>
            <dd className={cn("text-2xl font-bold tabular-nums text-slate-900", TONE[item.key])}>{item.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-slate-500">{formatKstTime(new Date(summary.dataUpdatedAt))} 기준 · 30초마다 갱신</p>
    </aside>
  );
}
