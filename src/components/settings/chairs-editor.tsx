"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { apiFetch, ApiRequestError } from "@/lib/auth/api-client";
import { type Chair, CHAIR_CODE_PATTERN, type ClinicSettings, MAX_CHAIRS } from "@/lib/domain/clinic";
import { nextChairDefaults } from "@/lib/settings/chairs";
import { Button, Card, CardTitle, FieldError, Input, Select } from "@/components/ui";
import { SETTINGS_QUERY_KEY } from "@/components/shared/queries";
import { OrderButtons, RemoveButton } from "./list-controls";
import { moveItem } from "@/lib/list";

/** auto: 코드·이름을 자동으로 채운 새 열 — 종류를 바꾸면 코드·이름도 그 종류에 맞게 다시 채운다 */
type Draft = Chair & { key: string; saved: boolean; auto?: boolean };
let seq = 0;
const C = "min-h-9 py-1 text-sm";

/**
 * 체어·열 (F-14, T4-4) — 캘린더 열의 순서·이름·묶음(과)·종류. 코드는 예약에 저장되므로 저장한 뒤에는 바꾸지 않는다.
 * 묶음 이름이 같은 열은 캘린더에서 한데 묶여 위에 묶음 이름이 보인다.
 * 새 열은 코드·이름을 자동으로 채운다(진료 체어 C5 "체어 5", 상담실 R2 "상담실 2") — 바로 저장할 수 있고 이름은 고칠 수 있다(F-15).
 * 잘못된 값은 그 줄에만 표시한다. 열은 최대 MAX_CHAIRS개(서버도 같은 한도).
 */
export function ChairsEditor({ settings, onSaved }: { settings: ClinicSettings; onSaved: (message: string) => void }) {
  const queryClient = useQueryClient();
  const [rows, setRows] = useState<Draft[]>(() => settings.chairs.map((c) => ({ ...c, key: `c-${(seq += 1)}`, saved: true })));
  const update = (key: string, patch: Partial<Draft>) => setRows((list) => list.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const move = (i: number, d: number) => setRows((list) => moveItem(list, i, d));

  const codes = rows.map((r) => r.code.trim());
  /** 줄마다 고칠 것 (F-15: 오류는 그 줄에만) */
  const rowProblem = (r: Draft): string | null => {
    const code = r.code.trim();
    if (!CHAIR_CODE_PATTERN.test(code)) return "코드는 영문·숫자·한글·_- 로 1~10자";
    if (codes.filter((c) => c === code).length > 1) return "같은 코드가 다른 줄에도 있음";
    if (!r.name.trim()) return "이름을 넣으세요";
    return null;
  };
  const problems: string[] = [];
  if (rows.some((r) => rowProblem(r) !== null)) problems.push("빨간 줄을 고친 뒤 저장하세요.");
  if (!rows.some((r) => r.kind === "CHAIR")) problems.push("진료 체어가 하나 이상 있어야 합니다.");

  const save = useMutation({
    mutationFn: () =>
      apiFetch("/api/settings/chairs", {
        method: "PUT",
        body: { chairs: rows.map((r) => ({ code: r.code.trim(), name: r.name.trim(), kind: r.kind, ...(r.group?.trim() ? { group: r.group.trim() } : {}) })) },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEY });
      setRows((list) => list.map((r) => ({ ...r, saved: true })));
      onSaved("체어·열을 저장했습니다.");
    },
  });

  return (
    <Card className="p-3">
      <CardTitle>체어·열</CardTitle>
      <p className="mb-2 text-sm text-slate-600">캘린더 열 순서대로입니다. 종류는 두 가지입니다 — 진료 체어(모든 예약 항목), 상담실(고가 항목만). 수술실·위생실처럼 부르는 이름은 이름·묶음(과)에 자유롭게 쓰세요. 묶음 이름이 같은 열은 캘린더에서 위에 묶음 이름이 함께 보입니다.</p>
      <table className="text-sm">
        <thead className="text-left text-slate-600">
          <tr>
            <th className="w-16 py-1" />
            <th className="py-1">코드</th>
            <th className="py-1">이름</th>
            <th className="py-1">묶음(과)</th>
            <th className="py-1">종류</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.key} className={`border-t border-slate-100 ${rowProblem(r) ? "bg-red-50" : ""}`} aria-label={`열 ${i + 1}`}>
              <td className="whitespace-nowrap py-1">
                <OrderButtons name={r.name} index={i} count={rows.length} onMove={move} className={C} />
              </td>
              <td className="py-1 pr-2">
                <Input aria-label={`열 ${i + 1} 코드`} className={`${C} w-24`} value={r.code} disabled={r.saved} title={r.saved ? "저장한 코드는 바꿀 수 없습니다" : undefined} onChange={(e) => update(r.key, { code: e.target.value })} />
              </td>
              <td className="py-1 pr-2"><Input aria-label={`열 ${i + 1} 이름`} className={`${C} w-40`} maxLength={20} value={r.name} onChange={(e) => update(r.key, { name: e.target.value, auto: false })} /></td>
              <td className="py-1 pr-2"><Input aria-label={`열 ${i + 1} 묶음`} className={`${C} w-36`} maxLength={20} placeholder="예: 보철과" value={r.group ?? ""} onChange={(e) => update(r.key, { group: e.target.value })} /></td>
              <td className="py-1 pr-2">
                <Select
                  aria-label={`열 ${i + 1} 종류`}
                  className={`${C} w-auto`}
                  value={r.kind}
                  onChange={(e) => {
                    const kind = e.target.value as Chair["kind"];
                    // 자동으로 채운 새 열은 종류에 맞는 코드·이름으로 다시 채운다
                    const others = rows.filter((x) => x.key !== r.key).map((x) => x.code);
                    update(r.key, r.auto ? { kind, ...nextChairDefaults(others, kind) } : { kind });
                  }}
                >
                  <option value="CHAIR">진료 체어</option>
                  <option value="CONSULT_ROOM">상담실</option>
                </Select>
              </td>
              <td className="whitespace-nowrap py-1">
                <RemoveButton name={r.name} text="빼기" className={C} onRemove={() => setRows((list) => list.filter((x) => x.key !== r.key))} />
                {rowProblem(r) && <span className="ml-2 text-sm font-semibold text-red-700">{rowProblem(r)}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {(["CHAIR", "CONSULT_ROOM"] as const).map((kind) => (
          <Button
            key={kind}
            variant="secondary"
            className={C}
            disabled={rows.length >= MAX_CHAIRS}
            onClick={() =>
              setRows((list) => [
                ...list,
                { key: `c-${(seq += 1)}`, ...nextChairDefaults(list.map((x) => x.code), kind), kind, group: list.at(-1)?.group, saved: false, auto: true },
              ])
            }
          >
            {kind === "CHAIR" ? "+ 진료 체어 추가" : "+ 상담실 추가"}
          </Button>
        ))}
        <Button className={C} disabled={problems.length > 0 || save.isPending} onClick={() => save.mutate()}>{save.isPending ? "저장 중…" : "체어·열 저장"}</Button>
        <span className="text-sm text-slate-600">
          열 {rows.length}개 (최대 {MAX_CHAIRS}개){rows.length >= MAX_CHAIRS && " — 더 넣으려면 쓰지 않는 열을 빼세요"}
        </span>
        <div role="alert">
          {problems.map((p) => <FieldError key={p}>{p}</FieldError>)}
          {save.isError && <FieldError>{save.error instanceof ApiRequestError ? save.error.message : "저장하지 못했습니다."}</FieldError>}
        </div>
      </div>
    </Card>
  );
}
