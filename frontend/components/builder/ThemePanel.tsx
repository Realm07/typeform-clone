"use client";

import { Icon } from "@/components/shared/Icon";
import { FONT_OPTIONS, formBackground, formThemeStyle } from "@/lib/theme";
import { THEME_PRESETS } from "@/lib/themes";
import type { FontFamily, Form, FormSettingsPatch } from "@/lib/types";

interface ThemePanelProps {
  form: Form;
  onPatch: (patch: FormSettingsPatch) => void;
}

export function ThemePanel({ form, onPatch }: ThemePanelProps) {
  const previewStyle = {
    ...formThemeStyle(form),
    background: formBackground(form),
  };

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
            Theme presets
            <span className="builder-field-count">{THEME_PRESETS.length}</span>
          </span>
          <div className="theme-preset-grid">
            {THEME_PRESETS.map((preset) => {
              const active =
                form.background_color.toLowerCase() ===
                  preset.background_color.toLowerCase() &&
                (form.background_color_2 || "").toLowerCase() ===
                  (preset.background_color_2 || "").toLowerCase() &&
                form.theme_color.toLowerCase() ===
                  preset.theme_color.toLowerCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={
                    active
                      ? "theme-preset theme-preset-active"
                      : "theme-preset"
                  }
                  aria-pressed={active}
                  onClick={() =>
                    onPatch({
                      background_color: preset.background_color,
                      background_color_2: preset.background_color_2,
                      theme_color: preset.theme_color,
                    })
                  }
                  title={preset.name}
                >
                  <span
                    className="theme-preset-swatch"
                    style={{
                      background: preset.background_color_2
                        ? `linear-gradient(135deg, ${preset.background_color}, ${preset.background_color_2})`
                        : preset.background_color,
                    }}
                  >
                    <span style={{ background: preset.theme_color }} />
                  </span>
                  <span className="theme-preset-name">{preset.name}</span>
                </button>
              );
            })}
          </div>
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
    </section>
  );
}
