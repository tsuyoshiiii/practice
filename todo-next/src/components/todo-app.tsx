"use client";

import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  MAX_TITLE_LENGTH,
  type Todo,
  addTodo,
  clearCompleted,
  removeTodo,
  setAllCompleted,
  toggleTodo,
  updateTodoTitle,
  useTodos,
} from "@/lib/todo-store";

type Filter = "all" | "active" | "completed";

const FILTERS: {
  value: Filter;
  label: string;
  empty: { title: string; note: string };
  test: (todo: Todo) => boolean;
}[] = [
  {
    value: "all",
    label: "すべて",
    empty: { title: "今日のやることを書き出しましょう。", note: "上の欄に入力して Enter で追加できます。" },
    test: () => true,
  },
  {
    value: "active",
    label: "未完了",
    empty: { title: "未完了のタスクはありません。", note: "おつかれさまでした。" },
    test: (t) => !t.completed,
  },
  {
    value: "completed",
    label: "完了",
    empty: { title: "完了したタスクはまだありません。", note: "終わったらチェックを入れましょう。" },
    test: (t) => t.completed,
  },
];

const rowPadding = "px-4 sm:px-6";

// ---- 今日の日付（ブラウザのタイムゾーンで表示。サーバー描画中は null） ----

const dateFormat = new Intl.DateTimeFormat("ja-JP", { month: "long", day: "numeric", weekday: "short" });
const noopSubscribe = () => () => {};

function useToday(): string | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => dateFormat.format(new Date()),
    () => null,
  );
}

// ---- アイコン ----

function Icon({ paths, className = "size-4" }: { paths: string[]; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

const ICONS = {
  plus: ["M12 5v14", "M5 12h14"],
  check: ["M20 6 9 17l-5-5"],
  pencil: [
    "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
    "m15 5 4 4",
  ],
  trash: ["M3 6h18", "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6", "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"],
};

// ---- 画面 ----

export function TodoApp() {
  const todos = useTodos();
  const today = useToday();
  const [filter, setFilter] = useState<Filter>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const current = FILTERS.find((f) => f.value === filter) ?? FILTERS[0];
  const list = todos ?? [];
  const visible = list.filter(current.test);
  const activeCount = list.filter((t) => !t.completed).length;
  const completedCount = list.length - activeCount;
  const hasTodos = list.length > 0;
  const progress = hasTodos ? Math.round((completedCount / list.length) * 100) : 0;

  return (
    <main className="mx-auto w-full max-w-xl px-4 pt-12 pb-20 sm:pt-20">
      <header className="mb-7 px-1">
        <p className="text-sm tracking-[0.15em] text-muted">{today ?? " "}</p>
        <h1 className="mt-1.5 font-serif text-4xl font-semibold tracking-wider text-ink">やること</h1>

        {hasTodos && (
          <div className="mt-6">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-ink-soft tabular-nums">
                {`${list.length} 件中 ${completedCount} 件 完了`}
              </span>
              <button
                type="button"
                onClick={() => setAllCompleted(activeCount > 0)}
                className="rounded text-muted underline decoration-line underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
              >
                {activeCount > 0 ? "すべて完了にする" : "すべて未完了に戻す"}
              </button>
            </div>
            <div
              role="progressbar"
              aria-label="完了の割合"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="mt-2.5 h-1 overflow-hidden rounded-full bg-line"
            >
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </header>

      <section className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addTodo(draft);
            setDraft("");
          }}
          className={`flex items-center gap-3 border-b border-line py-3.5 transition-colors focus-within:bg-accent-soft/40 ${rowPadding}`}
        >
          <Icon paths={ICONS.plus} className="size-5 shrink-0 text-accent" />
          <label htmlFor="new-todo" className="sr-only">
            新しいタスク
          </label>
          <input
            id="new-todo"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            autoComplete="off"
            maxLength={MAX_TITLE_LENGTH}
            placeholder="新しいタスクを入力…"
            className="min-w-0 flex-1 bg-transparent py-1 text-base text-ink placeholder:text-muted focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded-full bg-accent px-4 py-1.5 text-sm font-medium text-on-accent shadow-sm transition hover:bg-accent-strong active:scale-[0.97]"
          >
            追加
          </button>
        </form>

        {todos === null ? (
          <p className="px-6 py-14 text-center text-sm text-muted">読み込み中…</p>
        ) : visible.length > 0 ? (
          <ul>
            {visible.map((todo) => (
              <TodoItem
                key={todo.id}
                todo={todo}
                editing={todo.id === editingId}
                onEdit={() => setEditingId(todo.id)}
                onDone={() => setEditingId(null)}
              />
            ))}
          </ul>
        ) : (
          <div className="px-6 py-14 text-center">
            <p className="font-serif text-lg text-ink-soft">{current.empty.title}</p>
            <p className="mt-1.5 text-sm text-muted">{current.empty.note}</p>
          </div>
        )}

        {hasTodos && (
          <div
            className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-line py-3 text-sm ${rowPadding}`}
          >
            <span aria-live="polite" className="text-muted tabular-nums">
              {`残り ${activeCount} 件`}
            </span>
            <div role="group" aria-label="表示の切り替え" className="flex rounded-full bg-paper p-0.5 ring-1 ring-line">
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  aria-pressed={f.value === filter}
                  onClick={() => setFilter(f.value)}
                  className={`rounded-full px-3 py-1 transition-colors ${
                    f.value === filter ? "bg-card font-medium text-ink shadow-sm" : "text-muted hover:text-ink"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={clearCompleted}
              disabled={completedCount === 0}
              className="rounded text-muted transition-colors hover:text-danger disabled:pointer-events-none disabled:opacity-40"
            >
              完了済みを削除
            </button>
          </div>
        )}
      </section>

      <p className="mt-6 text-center text-xs leading-relaxed text-muted">
        ダブルクリックで編集
        <span className="mx-2 text-line">|</span>
        <Kbd>Enter</Kbd> で保存
        <span className="mx-2 text-line">|</span>
        <Kbd>Esc</Kbd> で取り消し
      </p>
    </main>
  );
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-line bg-card px-1.5 py-0.5 font-sans text-[0.7rem] text-ink-soft shadow-[0_1px_0_var(--line)]">
      {children}
    </kbd>
  );
}

function TodoItem({
  todo,
  editing,
  onEdit,
  onDone,
}: {
  todo: Todo;
  editing: boolean;
  onEdit: () => void;
  onDone: () => void;
}) {
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);

  // 編集を終えたら「編集」ボタンにフォーカスを戻す
  useEffect(() => {
    if (!editing && restoreFocus.current) {
      restoreFocus.current = false;
      editButtonRef.current?.focus();
    }
  }, [editing]);

  function finish(title: string | null) {
    if (title !== null) updateTodoTitle(todo.id, title);
    restoreFocus.current = true;
    onDone();
  }

  const itemClass = `group flex min-h-14 items-center gap-3.5 border-b border-line py-2.5 last:border-b-0 motion-safe:animate-item-in ${rowPadding}`;

  if (editing) {
    return (
      <li className={`${itemClass} bg-accent-soft/40`}>
        <span className="size-5 shrink-0" aria-hidden="true" />
        <EditField initial={todo.title} onFinish={finish} />
      </li>
    );
  }

  const iconButtonClass =
    "grid size-8 place-items-center rounded-lg text-muted transition-colors hover:bg-accent-soft";

  return (
    <li className={`${itemClass} transition-colors hover:bg-paper/60`}>
      <span className="grid shrink-0 place-items-center">
        <input
          type="checkbox"
          checked={todo.completed}
          onChange={() => toggleTodo(todo.id)}
          aria-label={`「${todo.title}」を完了にする`}
          className="peer col-start-1 row-start-1 size-5 cursor-pointer appearance-none rounded-full border-[1.5px] border-muted/50 transition-colors hover:border-accent checked:border-accent checked:bg-accent"
        />
        <Icon
          paths={ICONS.check}
          className="pointer-events-none col-start-1 row-start-1 size-3 text-on-accent opacity-0 transition-opacity peer-checked:opacity-100"
        />
      </span>
      <span
        onDoubleClick={onEdit}
        className={`min-w-0 flex-1 cursor-text leading-relaxed wrap-anywhere transition-colors ${
          todo.completed ? "text-muted line-through decoration-muted/60" : "text-ink"
        }`}
      >
        {todo.title}
      </span>
      <div className="flex shrink-0 gap-0.5 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0">
        <button
          ref={editButtonRef}
          type="button"
          onClick={onEdit}
          aria-label={`「${todo.title}」を編集`}
          className={`${iconButtonClass} hover:text-ink`}
        >
          <Icon paths={ICONS.pencil} />
        </button>
        <button
          type="button"
          onClick={() => removeTodo(todo.id)}
          aria-label={`「${todo.title}」を削除`}
          className={`${iconButtonClass} hover:text-danger`}
        >
          <Icon paths={ICONS.trash} />
        </button>
      </div>
    </li>
  );
}

/** 編集用の入力欄。title を渡すと保存、null を渡すと取り消し。 */
function EditField({
  initial,
  onFinish,
}: {
  initial: string;
  onFinish: (title: string | null) => void;
}) {
  const [value, setValue] = useState(initial);
  const done = useRef(false);

  // Enter と blur で二重に確定しないようにする
  function finish(result: string | null) {
    if (done.current) return;
    done.current = true;
    onFinish(result);
  }

  return (
    <input
      type="text"
      autoFocus
      value={value}
      maxLength={MAX_TITLE_LENGTH}
      aria-label="タスクを編集"
      onChange={(e) => setValue(e.target.value)}
      onFocus={(e) => {
        const end = e.currentTarget.value.length;
        e.currentTarget.setSelectionRange(end, end);
      }}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return; // 日本語変換中の Enter は無視
        if (e.key !== "Enter" && e.key !== "Escape") return;
        // 確定後に「編集」ボタンへ移ったフォーカスに、同じキー入力が届いて再び編集が始まるのを防ぐ
        e.preventDefault();
        finish(e.key === "Enter" ? value : null);
      }}
      onBlur={() => finish(value)}
      className="min-w-0 flex-1 rounded-lg bg-card px-2.5 py-1.5 text-ink ring-1 ring-accent focus:outline-none"
    />
  );
}
