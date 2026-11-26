import { expect, type Page, test } from "@playwright/test";
import { apiAs, login } from "./support";

/**
 * F-17 — 예약 캘린더 옆 '오늘 요약'. 항목·순서는 [편집] → [캘린더 요약](관리자), 권한이 없는 항목은 안 보임.
 * 시나리오가 바꾼 설정은 끝에서 첫 설치 값으로 되돌린다.
 */
const INITIAL = ["total", "arrived", "remaining", "noShow", "consultations"];
const panel = (page: Page) => page.getByRole("complementary", { name: "오늘 요약" });
const labels = (page: Page) => panel(page).locator("dt").allInnerTexts();

test("요약 칸: 관리자는 첫 설치 값 5개, 프론트는 상담 없이 4개. 숫자는 내원 보드 요약과 같다", async ({ browser }) => {
  const admin = await (await browser.newContext()).newPage();
  await login(admin, "admin");
  await admin.goto("/calendar");
  await expect(panel(admin)).toBeVisible();
  await expect.poll(() => labels(admin)).toEqual(["오늘 예약", "내원", "잔여", "노쇼", "상담"]);
  const api = await apiAs("admin");
  const board = ((await (await api.get("/api/board")).json()) as { summary: Record<string, number> }).summary;
  await api.dispose();
  const value = (label: string) => panel(admin).locator("div", { has: admin.getByText(label, { exact: true }) }).locator("dd");
  await expect(value("오늘 예약")).toHaveText(String(board.total));
  await expect(value("노쇼")).toHaveText(String(board.noShow));
  await admin.context().close();

  const front = await (await browser.newContext()).newPage();
  await login(front, "front1");
  await front.goto("/calendar");
  await expect.poll(() => labels(front)).toEqual(["오늘 예약", "내원", "잔여", "노쇼"]);
  await front.context().close();
});

test("관리자가 [편집] → [캘린더 요약]에서 항목·순서를 바꾸면 요약 칸이 그대로 바뀐다", async ({ page }) => {
  await login(page, "admin");
  await page.goto("/calendar");
  await page.getByRole("group", { name: "화면" }).getByRole("button", { name: "편집" }).click();
  await page.getByRole("navigation", { name: "편집 메뉴" }).getByRole("button", { name: "캘린더 요약" }).click();
  await page.getByRole("button", { name: "상담 빼기" }).click();
  await page.getByRole("button", { name: "워크인 더하기" }).click();
  await page.getByRole("button", { name: "노쇼 위로" }).click();
  await page.getByRole("button", { name: "캘린더 요약 저장" }).click();
  await expect(page.getByRole("status").filter({ hasText: "캘린더 요약을 저장했습니다." })).toBeVisible();
  await page.getByRole("group", { name: "화면" }).getByRole("button", { name: "캘린더" }).click();
  await expect.poll(() => labels(page)).toEqual(["오늘 예약", "내원", "노쇼", "잔여", "워크인"]);

  // 접으면 이 브라우저에 기억된다
  await panel(page).getByRole("button", { name: /접기/ }).click();
  await expect(panel(page)).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: /오늘 요약/ })).toBeVisible();
  await page.getByRole("button", { name: /오늘 요약/ }).click();
  await expect(panel(page)).toBeVisible();

  // 되돌리기
  const api = await apiAs("admin");
  expect((await api.put("/api/settings/calendar-summary", { data: { items: INITIAL } })).status()).toBe(200);
  await api.dispose();
});
