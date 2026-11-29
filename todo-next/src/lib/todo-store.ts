import { useSyncExternalStore } from "react";

export type Todo = {
  id: string;
  title: string;
  completed: boolean;
};

const STORAGE_KEY = "todo-next.v1";
export const MAX_TITLE_LENGTH = 200;

// null = まだ localStorage から読み込んでいない（サーバー描画中も null）
let todos: Todo[] | null = null;
const listeners = new Set<() => void>();

function load(): Todo[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(data)) return [];
    return data
      .filter(
        (t): t is Todo =>
          typeof t === "object" &&
          t !== null &&
          typeof t.id === "string" &&
          typeof t.title === "string",
      )
      .map((t) => ({ id: t.id, title: t.title, completed: Boolean(t.completed) }));
  } catch {
    return [];
  }
}

function emit() {
  listeners.forEach((listener) => listener());
}

function onStorage(event: StorageEvent) {
  // 別のタブで変更されたら読み直す
  if (event.key !== STORAGE_KEY) return;
  todos = load();
  emit();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): Todo[] {
  if (todos === null) todos = load();
  return todos;
}

function getServerSnapshot(): Todo[] | null {
  return null;
}

/** タスク一覧。サーバー描画中とハイドレーション中は null。 */
export function useTodos(): Todo[] | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

function update(next: Todo[]) {
  todos = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // 保存できない環境（プライベートモードなど）ではメモリ上だけで動作する
  }
  emit();
}

function newId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // 下のフォールバックを使う
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export function addTodo(title: string) {
  const trimmed = title.trim().slice(0, MAX_TITLE_LENGTH);
  if (!trimmed) return;
  update([...getSnapshot(), { id: newId(), title: trimmed, completed: false }]);
}

export function toggleTodo(id: string) {
  update(getSnapshot().map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
}

/** タイトルを変更する。空にした場合は削除する。 */
export function updateTodoTitle(id: string, title: string) {
  const trimmed = title.trim().slice(0, MAX_TITLE_LENGTH);
  if (!trimmed) {
    removeTodo(id);
    return;
  }
  update(getSnapshot().map((t) => (t.id === id ? { ...t, title: trimmed } : t)));
}

export function removeTodo(id: string) {
  update(getSnapshot().filter((t) => t.id !== id));
}

export function setAllCompleted(completed: boolean) {
  update(getSnapshot().map((t) => ({ ...t, completed })));
}

export function clearCompleted() {
  update(getSnapshot().filter((t) => !t.completed));
}
