import type { Chair } from "@/lib/domain/clinic";

/**
 * 새 열의 코드·이름을 자동으로 정한다 (F-15). 진료 체어는 C, 상담실은 R 다음 번호(이미 있는 코드와 겹치지 않게).
 * 예: C1~C4, R1이 있으면 새 진료 체어는 C5 "체어 5", 새 상담실은 R2 "상담실 2". 관리자는 이름을 바꿀 수 있다.
 */
export function nextChairDefaults(existingCodes: readonly string[], kind: Chair["kind"]): { code: string; name: string } {
  const prefix = kind === "CHAIR" ? "C" : "R";
  const taken = new Set(existingCodes.map((code) => code.trim().toUpperCase()));
  const used = existingCodes.map((code) => new RegExp(`^${prefix}(\\d+)$`, "i").exec(code.trim())).flatMap((m) => (m ? [Number(m[1])] : []));
  let n = (used.length > 0 ? Math.max(...used) : 0) + 1;
  while (taken.has(`${prefix}${n}`)) n += 1;
  return { code: `${prefix}${n}`, name: kind === "CHAIR" ? `체어 ${n}` : `상담실 ${n}` };
}
