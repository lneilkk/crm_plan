import { describe, expect, it } from "vitest";
import { nextChairDefaults } from "./chairs";

describe("새 열 코드·이름 자동 (F-15)", () => {
  it("진료 체어는 C 다음 번호, 상담실은 R 다음 번호", () => {
    expect(nextChairDefaults(["C1", "C2", "C3", "C4", "R1"], "CHAIR")).toEqual({ code: "C5", name: "체어 5" });
    expect(nextChairDefaults(["C1", "C2", "C3", "C4", "R1"], "CONSULT_ROOM")).toEqual({ code: "R2", name: "상담실 2" });
  });
  it("빈 목록·다른 모양의 코드가 섞여도 겹치지 않는다", () => {
    expect(nextChairDefaults([], "CHAIR")).toEqual({ code: "C1", name: "체어 1" });
    expect(nextChairDefaults(["E1", "수술실", "c7"], "CHAIR").code).toBe("C8");
    expect(nextChairDefaults(["C2"], "CHAIR").code).toBe("C3");
  });
});
