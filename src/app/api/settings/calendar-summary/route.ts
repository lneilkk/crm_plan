import { z } from "zod";
import { CALENDAR_SUMMARY_KEYS } from "@/lib/calendar/summary";
import { defineRoute } from "@/server/api/define-route";
import { saveCalendarSummaryKeys } from "@/server/settings/calendar-summary";

/** [편집] → [캘린더 요약] — F-17. 보일 항목과 순서(아는 항목만, 겹침 없이). 감사 행에 항목 코드만 남긴다. */
export const PUT = defineRoute({
  permission: "settings.write",
  audit: "SETTINGS_CALENDAR_SUMMARY_UPDATE",
  body: z.strictObject({
    items: z
      .array(z.enum(CALENDAR_SUMMARY_KEYS as [string, ...string[]]))
      .max(CALENDAR_SUMMARY_KEYS.length)
      .refine((items) => new Set(items).size === items.length, { message: "duplicate" }),
  }),
  handler: async (ctx) => {
    const items = await saveCalendarSummaryKeys(ctx.db, ctx.body.items as typeof CALENDAR_SUMMARY_KEYS, ctx.staff.id);
    ctx.audit({ items: items.join(",") });
    return { items };
  },
});
