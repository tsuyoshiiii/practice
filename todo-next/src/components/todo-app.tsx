"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { type DueTone, describeDue, shortDate, useTodayKey } from "@/lib/due";
import {
  MAX_TITLE_LENGTH,
  type Todo,
  addTodo,
  clearCompleted,
  removeTodo,
  setAllCompleted,
  setTodoDue,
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

const rowPadding = "px-4 sm:px-7";

const dateFormat = new Intl.DateTimeFormat("ja-JP", { year: "numeric", month: "long", day: "numeric", weekday: "short" });

function formatToday(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return dateFormat.format(new Date(y, m - 1, d));
}

// ---- アイコン ----

function Icon({ paths, className = "size-4" }: { paths: string[]; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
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
  x: ["M18 6 6 18", "m6 6 12 12"],
  calendar: ["M8 2v4", "M16 2v4", "M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z", "M3 10h18"],
  pencil: [
    "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
    "m15 5 4 4",
  ],
  trash: ["M3 6h18", "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6", "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"],
};

// ---- 画面 ----

export function TodoApp() {
  const todos = useTodos();
  const today = useTodayKey();
  const [filter, setFilter] = useState<Filter>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [draftDue, setDraftDue] = useState<string | null>(null);

  const current = FILTERS.find((f) => f.value === filter) ?? FILTERS[0];
  const list = todos ?? [];
  const visible = list.filter(current.test);
  const activeCount = list.filter((t) => !t.completed).length;
  const completedCount = list.length - activeCount;
  const overdueCount =
    today === null ? 0 : list.filter((t) => !t.completed && t.due !== null && t.due < today).length;
  const hasTodos = list.length > 0;
  const progress = hasTodos ? Math.round((completedCount / list.length) * 100) : 0;

  return (
    <main className="mx-auto w-full max-w-xl px-4 pt-14 pb-20 sm:pt-24">
      <header className="mb-8 px-1">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="font-display text-[0.95rem] tracking-[0.18em] text-muted">
              {today ? formatToday(today) : " "}
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold tracking-[0.12em] text-ink">やること</h1>
          </div>
          {hasTodos && (
            <p className="text-right leading-none text-ink" aria-hidden="true">
              <span className="font-display text-5xl font-light tabular-nums">{progress}</span>
              <span className="ml-0.5 font-display text-xl font-light text-muted">%</span>
            </p>
          )}
        </div>

        {hasTodos && (
          <div className="mt-6">
            <div
              role="progressbar"
              aria-label="完了の割合"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="h-px bg-line"
            >
              <div
                className="h-full bg-accent transition-[width] duration-700 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
              <span className="text-ink-soft tabular-nums">
                {`${list.length} 件中 ${completedCount} 件 完了`}
                {overdueCount > 0 && (
                  <span className="ml-3 inline-flex items-center gap-1.5 text-danger">
                    <span className="size-1.5 rounded-full bg-danger" aria-hidden="true" />
                    {`期限切れ ${overdueCount} 件`}
                  </span>
                )}
              </span>
              <button
                type="button"
                onClick={() => setAllCompleted(activeCount > 0)}
                className="rounded-sm text-muted underline decoration-line underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
              >
                {activeCount > 0 ? "すべて完了にする" : "すべて未完了に戻す"}
              </button>
            </div>
          </div>
        )}
      </header>

      <section className="overflow-hidden rounded-xl border border-line bg-card shadow-card">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (addTodo(draft, draftDue)) {
              setDraft("");
              setDraftDue(null);
            }
          }}
          className={`flex items-center gap-3 border-b border-line py-4 transition-colors focus-within:bg-accent-soft/50 ${rowPadding}`}
        >
          <Icon paths={ICONS.plus} className="size-5 shrink-0 text-muted" />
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
            className="min-w-0 flex-1 bg-transparent py-1 text-base text-ink placeholder:text-muted/80 focus:outline-none"
          />
          {draftDue ? (
            <span className="flex shrink-0 items-center rounded-md bg-accent-soft text-sm text-ink-soft ring-1 ring-line">
              <DuePicker
                value={draftDue}
                onChange={setDraftDue}
                label={`期限 ${shortDate(draftDue)}（変更）`}
                className="flex items-center gap-1.5 rounded-l-md py-1 pr-1 pl-2.5 tabular-nums hover:text-ink"
              >
                <Icon paths={ICONS.calendar} className="size-3.5" />
                {shortDate(draftDue)}
              </DuePicker>
              <button
                type="button"
                onClick={() => setDraftDue(null)}
                aria-label="期限を外す"
                className="grid size-7 place-items-center rounded-r-md text-muted hover:text-ink"
              >
                <Icon paths={ICONS.x} className="size-3.5" />
              </button>
            </span>
          ) : (
            <DuePicker
              value={null}
              onChange={setDraftDue}
              label="期限を設定"
              className="grid size-8 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-accent-soft hover:text-ink"
            >
              <Icon paths={ICONS.calendar} />
            </DuePicker>
          )}
          <button
            type="submit"
            className="shrink-0 rounded-md bg-accent px-4 py-1.5 text-sm font-medium tracking-[0.12em] text-on-accent transition hover:bg-accent-strong active:scale-[0.97]"
          >
            追加
          </button>
        </form>

        {todos === null || today === null ? (
          <p className="px-6 py-16 text-center text-sm text-muted">読み込み中…</p>
        ) : visible.length > 0 ? (
          <ul>
            {visible.map((todo) => (
              <TodoItem
                key={todo.id}
                todo={todo}
                today={today}
                editing={todo.id === editingId}
                onEdit={() => setEditingId(todo.id)}
                onDone={() => setEditingId(null)}
              />
            ))}
          </ul>
        ) : (
          <div className="px-6 py-16 text-center">
            <p className="font-serif text-lg tracking-wider text-ink-soft">{current.empty.title}</p>
            <p className="mt-2 text-sm text-muted">{current.empty.note}</p>
          </div>
        )}

        {hasTodos && (
          <div
            className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-line py-3.5 text-sm ${rowPadding}`}
          >
            <span aria-live="polite" className="text-muted tabular-nums">
              {`残り ${activeCount} 件`}
            </span>
            <div role="group" aria-label="表示の切り替え" className="flex rounded-lg bg-paper p-0.5 ring-1 ring-line">
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  aria-pressed={f.value === filter}
                  onClick={() => setFilter(f.value)}
                  className={`rounded-md px-3 py-1 transition-colors ${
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
              className="rounded-sm text-muted transition-colors hover:text-danger disabled:pointer-events-none disabled:opacity-40"
            >
              完了済みを削除
            </button>
          </div>
        )}
      </section>

      <p className="mt-7 text-center text-xs leading-relaxed tracking-wide text-muted">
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

/**
 * 押すとブラウザの日付選択を開くボタン。日付の入力欄そのものは見えないように置く。
 * 選択画面の「クリア」などで空にした場合は null を渡す。
 */
function DuePicker({
  value,
  onChange,
  label,
  className,
  children,
}: {
  value: string | null;
  onChange: (due: string | null) => void;
  label: string;
  className: string;
  children: ReactNode;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  function open() {
    const input = inputRef.current;
    if (!input) return;
    try {
      input.showPicker();
    } catch {
      // showPicker に対応していないブラウザでは入力欄にフォーカスする
      input.focus();
    }
  }

  return (
    <span className="relative inline-flex">
      <button type="button" onClick={open} aria-label={label} title={label} className={className}>
        {children}
      </button>
      <input
        ref={inputRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
        className="pointer-events-none absolute bottom-0 left-0 h-px w-full opacity-0"
      />
    </span>
  );
}

const DUE_TONE_CLASS: Record<DueTone, string> = {
  overdue: "text-danger",
  today: "bg-accent px-2 text-on-accent",
  soon: "text-ink-soft",
  later: "text-muted",
};

function TodoItem({
  todo,
  today,
  editing,
  onEdit,
  onDone,
}: {
  todo: Todo;
  today: string;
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

  const itemClass = `group flex min-h-15 items-center gap-4 border-b border-line py-3 last:border-b-0 motion-safe:animate-item-in ${rowPadding}`;

  if (editing) {
    return (
      <li className={`${itemClass} bg-accent-soft/50`}>
        <span className="size-5 shrink-0" aria-hidden="true" />
        <EditField initial={todo.title} onFinish={finish} />
      </li>
    );
  }

  const iconButtonClass =
    "grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-accent-soft";
  const due = todo.due === null ? null : describeDue(todo.due, today);

  return (
    <li className={`${itemClass} transition-colors hover:bg-accent-soft/40`}>
      <span className="grid shrink-0 place-items-center">
        <input
          type="checkbox"
          checked={todo.completed}
          onChange={() => toggleTodo(todo.id)}
          aria-label={`「${todo.title}」を完了にする`}
          className="peer col-start-1 row-start-1 size-5 cursor-pointer appearance-none rounded-full border border-muted/60 transition-colors hover:border-ink checked:border-accent checked:bg-accent"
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
      {todo.due !== null && due !== null && (
        <DuePicker
          value={todo.due}
          onChange={(value) => setTodoDue(todo.id, value)}
          label={`「${todo.title}」の期限 ${shortDate(todo.due)}（変更）`}
          className={`shrink-0 rounded-sm py-0.5 text-xs tracking-wide whitespace-nowrap tabular-nums transition-opacity hover:opacity-75 ${
            todo.completed ? "text-muted" : DUE_TONE_CLASS[due.tone]
          }`}
        >
          {due.label}
        </DuePicker>
      )}
      <div className="flex shrink-0 gap-0.5 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0">
        {todo.due === null && (
          <DuePicker
            value={null}
            onChange={(value) => setTodoDue(todo.id, value)}
            label={`「${todo.title}」の期限を設定`}
            className={`${iconButtonClass} hover:text-ink`}
          >
            <Icon paths={ICONS.calendar} />
          </DuePicker>
        )}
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
      className="min-w-0 flex-1 rounded-md bg-card px-2.5 py-1.5 text-ink ring-1 ring-ink-soft focus:outline-none"
    />
  );
}
