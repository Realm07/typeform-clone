"use client";

import { useRef, useState, type ChangeEvent, type CSSProperties } from "react";
import { Icon } from "@/components/shared/Icon";
import { api, getErrorMessage } from "@/lib/api";
import type { Question } from "@/lib/types";

interface QuestionFieldProps {
  question: Question;
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
  mode: "live" | "preview";
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function optionLetter(index: number): string {
  return LETTERS[index] || String(index + 1);
}

function readableFileName(value: string): string {
  if (!value) {
    return "";
  }
  if (value.startsWith("preview:")) {
    return value.slice("preview:".length);
  }
  const name = value.split("/").pop() || value;
  return name.replace(/^[a-f0-9]{10}-/, "");
}

export function QuestionField({
  question,
  value,
  onChange,
  autoFocus = false,
  mode,
}: QuestionFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scale = Math.max(1, Number(question.settings.scale || 5));

  if (question.type === "long_text") {
    return (
      <textarea
        className="fill-input fill-textarea"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Type your answer here…"
        autoFocus={autoFocus}
        rows={3}
        spellCheck
      />
    );
  }

  if (
    question.type === "short_text" ||
    question.type === "email" ||
    question.type === "number"
  ) {
    const inputType = question.type === "email" ? "email" : "text";
    return (
      <input
        className="fill-input"
        type={inputType}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={
          question.type === "email"
            ? "name@example.com"
            : question.type === "number"
              ? "Type a number…"
              : "Type your answer here…"
        }
        inputMode={question.type === "number" ? "decimal" : undefined}
        autoComplete={question.type === "email" ? "email" : "off"}
        autoFocus={autoFocus}
        spellCheck={question.type !== "email"}
      />
    );
  }

  if (question.type === "dropdown") {
    return (
      <div className="fill-select-wrapper">
        <select
          className="fill-select"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoFocus={autoFocus}
          aria-label={question.title}
        >
          <option value="">Choose an option…</option>
          {question.options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <Icon name="chevron-down" size={20} className="fill-select-icon" />
      </div>
    );
  }

  if (
    question.type === "multiple_choice" ||
    question.type === "yes_no"
  ) {
    const values =
      question.type === "yes_no" ? ["Yes", "No"] : question.options;
    const showKeys = question.type !== "yes_no";

    return (
      <div
        className={
          question.type === "yes_no"
            ? "fill-options fill-options-inline"
            : "fill-options"
        }
        role="group"
        aria-label={question.title}
      >
        {values.map((option, index) => {
          const selected = value === option;
          return (
            <button
              key={option}
              type="button"
              className={
                selected
                  ? "fill-option fill-option-selected"
                  : "fill-option"
              }
              onClick={() => onChange(option)}
              aria-pressed={selected}
              style={{ "--option-index": index } as CSSProperties}
            >
              {showKeys ? (
                <span className="fill-option-key">{optionLetter(index)}</span>
              ) : null}
              <span className="fill-option-label">{option}</span>
              {selected ? (
                <span className="fill-option-check">
                  <Icon name="check" size={15} />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    );
  }

  if (question.type === "rating") {
    const ratings = Array.from({ length: scale }, (_, index) => index + 1);
    return (
      <div className="fill-rating">
        <div className="fill-rating-buttons" role="group" aria-label={question.title}>
          {ratings.map((rating) => {
            const selected = value === String(rating);
            return (
              <button
                key={rating}
                type="button"
                className={
                  selected
                    ? "fill-rating-button fill-rating-button-selected"
                    : "fill-rating-button"
                }
                onClick={() => onChange(String(rating))}
                aria-pressed={selected}
                aria-label={`Rate ${rating} out of ${scale}`}
                style={{ "--option-index": rating - 1 } as CSSProperties}
              >
                {rating}
              </button>
            );
          })}
        </div>
        <div className="fill-rating-labels">
          <span>Not likely</span>
          <span>Very likely</span>
        </div>
      </div>
    );
  }

  const chosenFileName = readableFileName(value);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setUploadError("Files must be 4 MB or smaller.");
      event.target.value = "";
      return;
    }

    setUploadError("");

    if (mode === "preview") {
      onChange(`preview:${file.name}`);
      return;
    }

    setUploading(true);
    try {
      const uploaded = await api.uploadFile(file);
      onChange(uploaded.url);
    } catch (problem) {
      setUploadError(getErrorMessage(problem));
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  return (
    <div className="fill-upload">
      {chosenFileName ? (
        <div className="fill-upload-file">
          <span className="fill-upload-file-icon">
            <Icon name="file" size={20} />
          </span>
          <span className="fill-upload-file-name">{chosenFileName}</span>
          <button
            type="button"
            className="icon-button fill-upload-remove"
            onClick={() => onChange("")}
            aria-label="Remove file"
          >
            <Icon name="close" size={17} />
          </button>
        </div>
      ) : (
        <label
          className={
            uploading
              ? "fill-upload-dropzone fill-upload-uploading"
              : "fill-upload-dropzone"
          }
        >
          <input
            ref={fileInputRef}
            type="file"
            className="sr-only"
            onChange={handleFile}
            accept=".png,.jpg,.jpeg,.gif,.webp,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip"
            disabled={uploading}
          />
          <span className="fill-upload-icon">
            {uploading ? (
              <span className="spinner" />
            ) : (
              <Icon name="upload" size={22} />
            )}
          </span>
          <span className="fill-upload-title">
            {uploading ? "Uploading…" : "Choose a file"}
          </span>
          <span className="fill-upload-hint">
            4 MB max · images, PDFs, and documents
          </span>
        </label>
      )}
      {uploadError ? (
        <p className="fill-upload-error" role="alert">
          {uploadError}
        </p>
      ) : null}
    </div>
  );
}
