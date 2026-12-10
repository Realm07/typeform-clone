"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import {
  QUESTION_TYPES,
  questionTypeInfo,
} from "@/lib/question-types";
import type { Question, QuestionType } from "@/lib/types";

interface BuilderOutlineProps {
  questions: Question[];
  selected: number | "start" | "ending";
  adding: boolean;
  onSelect: (selection: number | "start" | "ending") => void;
  onReorder: (sourceId: number, targetId: number) => void;
  onAdd: (type: QuestionType) => void;
}

export function BuilderOutline({
  questions,
  selected,
  adding,
  onSelect,
  onReorder,
  onAdd,
}: BuilderOutlineProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | null>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const focusTimer = window.setTimeout(() => {
      footerRef.current
        ?.querySelector<HTMLButtonElement>('[role="menuitem"]')
        ?.focus();
    }, 0);

    function menuItems(): HTMLButtonElement[] {
      return Array.from(
        footerRef.current?.querySelectorAll<HTMLButtonElement>(
          '[role="menuitem"]:not([disabled])',
        ) || [],
      );
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        addButtonRef.current?.focus();
        return;
      }

      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
        return;
      }

      const items = menuItems();
      if (items.length === 0) return;
      event.preventDefault();
      const currentIndex = items.indexOf(
        document.activeElement as HTMLButtonElement,
      );
      const delta = event.key === "ArrowDown" ? 1 : -1;
      const nextIndex =
        currentIndex === -1
          ? 0
          : (currentIndex + delta + items.length) % items.length;
      items[nextIndex]?.focus();
    }

    function handlePointerDown(event: PointerEvent) {
      if (
        footerRef.current &&
        !footerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [menuOpen]);

  function handleDrop(targetId: number) {
    if (draggingId !== null && draggingId !== targetId) {
      onReorder(draggingId, targetId);
    }
    setDraggingId(null);
    setDragOverId(null);
  }

  function chooseType(type: QuestionType) {
    setMenuOpen(false);
    onAdd(type);
  }

  return (
    <aside className="builder-outline">
      <div className="builder-outline-head">
        <p className="builder-panel-label">Form outline</p>
        <span className="builder-outline-count">{questions.length}</span>
      </div>

      <div className="builder-outline-scroll">
        <button
          type="button"
          className={
            selected === "start"
              ? "outline-item outline-item-active"
              : "outline-item"
          }
          onClick={() => onSelect("start")}
        >
          <span className="outline-index">
            <Icon name="sparkles" size={15} />
          </span>
          <span className="outline-copy">
            <strong>Welcome screen</strong>
            <span>Title &amp; introduction</span>
          </span>
        </button>

        <div className="outline-question-list">
          {questions.map((question, index) => {
            const typeInfo = questionTypeInfo(question.type);
            const active = selected === question.id;
            return (
              <div
                key={question.id}
                role="button"
                tabIndex={0}
                draggable
                aria-pressed={active}
                className={[
                  "outline-item",
                  "outline-question",
                  active ? "outline-item-active" : "",
                  draggingId === question.id ? "outline-question-dragging" : "",
                  dragOverId === question.id ? "outline-question-over" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => onSelect(question.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelect(question.id);
                  }
                }}
                onDragStart={(event) => {
                  setDraggingId(question.id);
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", String(question.id));
                }}
                onDragEnd={() => {
                  setDraggingId(null);
                  setDragOverId(null);
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  setDragOverId(question.id);
                }}
                onDragLeave={() => {
                  setDragOverId((current) =>
                    current === question.id ? null : current,
                  );
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  handleDrop(question.id);
                }}
              >
                <span className="outline-drag" aria-hidden="true">
                  <Icon name="drag" size={14} />
                </span>
                <span className="outline-index">{index + 1}</span>
                <span className="outline-copy">
                  <strong>{question.title || "Untitled question"}</strong>
                  <span className="outline-meta">
                    <Icon name={typeInfo.icon} size={12} />
                    {typeInfo.label}
                    {question.required ? (
                      <span className="outline-required">Required</span>
                    ) : null}
                  </span>
                </span>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          className={
            selected === "ending"
              ? "outline-item outline-item-active"
              : "outline-item"
          }
          onClick={() => onSelect("ending")}
        >
          <span className="outline-index">
            <Icon name="check-circle" size={15} />
          </span>
          <span className="outline-copy">
            <strong>Thank you screen</strong>
            <span>After submission</span>
          </span>
        </button>
      </div>

      <div className="builder-outline-footer" ref={footerRef}>
        {menuOpen ? (
          <div
            className="add-question-menu"
            role="menu"
            aria-label="Question types"
          >
            <p className="add-question-heading">Add a question</p>
            <div className="add-question-grid">
              {QUESTION_TYPES.map((typeInfo) => (
                <button
                  key={typeInfo.type}
                  type="button"
                  role="menuitem"
                  className="add-question-option"
                  onClick={() => chooseType(typeInfo.type)}
                  disabled={adding}
                >
                  <span className="add-question-icon">
                    <Icon name={typeInfo.icon} size={16} />
                  </span>
                  <span>
                    <strong>{typeInfo.label}</strong>
                    <span>{typeInfo.hint}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <button
          ref={addButtonRef}
          type="button"
          className="builder-add-button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
        >
          {adding ? <span className="spinner" /> : <Icon name="plus" size={17} />}
          {adding ? "Adding…" : "Add question"}
        </button>
      </div>
    </aside>
  );
}
