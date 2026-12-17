import type { Copy } from "@/data/i18n";

export function closeCopy(form: Copy["form"], reason: "early" | "full" | "wait" | "schedule" | "open", when = "") {
  if (reason === "early") return form.closedEarly;
  if (reason === "full") return form.closedFull;
  if (reason === "wait") return when ? form.closedWaitAt.replace("{time}", when) : form.closedWait;
  if (reason === "schedule") return form.closedSchedule;
  return "";
}
