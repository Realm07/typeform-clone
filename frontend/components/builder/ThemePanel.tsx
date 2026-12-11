"use client";

import { useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { Modal } from "@/components/shared/Modal";
import { FONT_OPTIONS, formBackground, formThemeStyle } from "@/lib/theme";
import { THEME_PRESETS, type ThemePreset } from "@/lib/themes";
import type { FontFamily, Form, FormSettingsPatch } from "@/lib/types";

interface ThemePanelProps {
  form: Form;
  onPatch: (patch: FormSettingsPatch) => void;
}

function isActivePreset(form: Form, preset: ThemePreset): boolean {
  return (
    form.background_color.toLowerCase() ===
      preset.background_color.toLowerCase() &&
    (form.background_color_2 || "").toLowerCase() ===
      (preset.background_color_2 || "").toLowerCase() &&
    form.theme_color.toLowerCase() === preset.theme_color.toLowerCase()
  );
}

function presetBackground(preset: ThemePreset): string {
  return preset.background_color_2
    ? `linear-gradient(135deg, ${preset.background_color}, ${preset.background_color_2})`
    : preset.background_color;
}

export function ThemePanel({ form, onPatch }: ThemePanelProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const previewStyle = {
    ...formThemeStyle(form),
    background: formBackground(form),
  };
  const activeTheme = THEME_PRESETS.find((preset) =>
    isActivePreset(form, preset),
  );

  function applyPreset(preset: ThemePreset) {
    onPatch({
      background_color: preset.background_color,
      background_color_2: preset.background_color_2,
      theme_color: preset.theme_color,
    });
  }

  return (
    <section className="builder-panel">
      <div className="builder-panel-head">
        <div className="builder-panel-title">
          <Icon name="palette" size={16} />
          <h2>Design</h2>
        </div>
        <span className="builder-panel-hint">Saved automatically</span>
      </div>

      <div className="builder-panel-body">
        <div className="builder-theme-preview" style={previewStyle}>
          <span className="builder-theme-preview-mark">typeform</span>
          <span className="builder-theme-preview-progress">
            <span />
          </span>
          <p>How did you hear about us?</p>
          <span className="builder-theme-preview-option">
            <span />
            A friend or colleague
          </span>
          <span className="builder-theme-preview-option">
            <span />
            Instagram
          </span>
        </div>

        <div className="builder-field">
          <span className="builder-field-label">
            Theme
            <span className="builder-field-count">{THEME_PRESETS.length}</span>
          </span>
          <button
            type="button"
            className="theme-picker-trigger"
            onClick={() => setPickerOpen(true)}
            aria-haspopup="dialog"
          >
            <span
              className="theme-picker-trigger-swatch"
              style={{ background: formBackground(form) }}
              aria-hidden="true"
            >
              <span style={{ background: form.theme_color }} />
            </span>
            <span className="theme-picker-trigger-copy">
              <strong>{activeTheme?.name ?? "Custom colors"}</strong>
              <span>{activeTheme ? "Theme preset" : "Custom palette"}</span>
            </span>
            <span className="theme-picker-trigger-action">
              Change
              <Icon name="chevron-down" size={14} />
            </span>
          </button>
        </div>

        <div className="builder-field">
          <span className="builder-field-label">Colors</span>
          <div className="color-row">
            <label className="color-field">
              <input
                type="color"
                value={form.theme_color}
                onChange={(event) =>
                  onPatch({ theme_color: event.target.value })
                }
              />
              <span>
                <strong>Buttons &amp; accents</strong>
                <span>{form.theme_color.toUpperCase()}</span>
              </span>
            </label>
            <label className="color-field">
              <input
                type="color"
                value={form.background_color}
                onChange={(event) =>
                  onPatch({ background_color: event.target.value })
                }
              />
              <span>
                <strong>Background</strong>
                <span>{form.background_color.toUpperCase()}</span>
              </span>
            </label>
          </div>

          {form.background_color_2 ? (
            <div className="color-field">
              <input
                type="color"
                value={form.background_color_2}
                onChange={(event) =>
                  onPatch({ background_color_2: event.target.value })
                }
                aria-label="Gradient end color"
              />
              <span>
                <strong>Gradient end</strong>
                <span>{form.background_color_2.toUpperCase()}</span>
              </span>
              <button
                type="button"
                className="icon-button icon-button-sm"
                onClick={() => onPatch({ background_color_2: null })}
                aria-label="Remove gradient"
              >
                <Icon name="close" size={15} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="builder-text-button"
              onClick={() =>
                onPatch({ background_color_2: form.background_color })
              }
            >
              <Icon name="plus" size={14} />
              Add a gradient
            </button>
          )}
        </div>

        <div className="builder-field">
          <span className="builder-field-label">Font</span>
          <div className="builder-segmented">
            {FONT_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={
                  form.font_family === option.value
                    ? "builder-segment builder-segment-active"
                    : "builder-segment"
                }
                onClick={() =>
                  onPatch({ font_family: option.value as FontFamily })
                }
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <Modal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Choose a theme"
        size="large"
      >
        <p className="modal-text theme-picker-intro">
          Pick a starting palette for this form. You can fine-tune the colors
          and font afterward.
        </p>

        <div className="theme-picker-grid">
          {THEME_PRESETS.map((preset) => {
            const active = isActivePreset(form, preset);
            return (
              <button
                key={preset.id}
                type="button"
                className={
                  active
                    ? "theme-option theme-option-active"
                    : "theme-option"
                }
                aria-pressed={active}
                onClick={() => applyPreset(preset)}
              >
                <span
                  className="theme-option-swatch"
                  style={{ background: presetBackground(preset) }}
                  aria-hidden="true"
                >
                  <span style={{ background: preset.theme_color }} />
                </span>
                <span className="theme-option-label">
                  {preset.name}
                  {active ? <Icon name="check" size={14} /> : null}
                </span>
              </button>
            );
          })}
        </div>

        <div className="modal-actions theme-picker-footer">
          <span className="theme-picker-current">
            Current: <strong>{activeTheme?.name ?? "Custom palette"}</strong>
          </span>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setPickerOpen(false)}
          >
            Done
          </button>
        </div>
      </Modal>
    </section>
  );
}
