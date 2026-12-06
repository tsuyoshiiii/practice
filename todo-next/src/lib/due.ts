import { useSyncExternalStore } from "react";

export type DueTone = "overdue" | "today" | "soon" | "later";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];
const DAY_MS = 24 * 60 * 60 * 1000;

/** 端末のタイムゾーンでの日付を "YYYY-MM-DD" で返す。 */
export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parts(key: string): [number, number, number] {
  const [y, m, d] = key.split("-").map(Number);
  return [y, m, d];
}

/** due - today の日数（夏時間の影響を受けないよう UTC で数える）。 */
export function daysUntil(due: string, today: string): number {
  const [y1, m1, d1] = parts(due);
  const [y0, m0, d0] = parts(today);
  return Math.round((Date.UTC(y1, m1 - 1, d1) - Date.UTC(y0, m0 - 1, d0)) / DAY_MS);
}

/** "12/8(火)" のような短い日付。 */
export function shortDate(key: string): string {
  const [y, m, d] = parts(key);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${m}/${d}(${weekday})`;
}

/** 一覧に出す期限の表示と、その強調の度合い。 */
export function describeDue(due: string, today: string): { label: string; tone: DueTone } {
  const days = daysUntil(due, today);
  if (days < 0) return { label: `${-days}日超過`, tone: "overdue" };
  if (days === 0) return { label: "今日まで", tone: "today" };
  if (days === 1) return { label: "明日まで", tone: "soon" };
  if (days < 7) return { label: `${shortDate(due)}まで`, tone: "soon" };
  const [y] = parts(due);
  const [ty] = parts(today);
  return { label: `${y === ty ? "" : `${y}/`}${shortDate(due)}まで`, tone: "later" };
}

// ---- 今日の日付（日付が変わったら更新する。サーバー描画中は null） ----

function subscribeToday(onChange: () => void) {
  const timer = window.setInterval(onChange, 60_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

export function useTodayKey(): string | null {
  return useSyncExternalStore(
    subscribeToday,
    () => toDateKey(new Date()),
    () => null,
  );
}
