import type { CSSProperties } from "react";
import type { FontFamily, Form, FormSummary } from "./types";

export const FONT_STACKS: Record<FontFamily, string> = {
  sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  serif: 'Georgia, Cambria, "Times New Roman", Times, serif',
  mono: '"SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace',
};

export const FONT_OPTIONS: { value: FontFamily; label: string }[] = [
  { value: "sans", label: "Sans" },
  { value: "serif", label: "Serif" },
  { value: "mono", label: "Mono" },
];

type FormLook = Pick<
  Form | FormSummary,
  "theme_color" | "background_color" | "background_color_2" | "font_family"
>;

function cleanHex(value: string, fallback: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(cleanHex(hex, "#ffffff"));
  const values = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928
      ? value / 12.92
      : Math.pow((value + 0.055) / 1.055, 2.4);
  });
  return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
}

export function isDarkColor(hex: string): boolean {
  return luminance(hex) < 0.45;
}

export function contrastColor(hex: string): "#ffffff" | "#191919" {
  return isDarkColor(hex) ? "#ffffff" : "#191919";
}

export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(cleanHex(hex, "#191919"));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function formBackground(look: FormLook): string {
  const first = cleanHex(look.background_color, "#ffffff");
  if (!look.background_color_2) {
    return first;
  }
  const second = cleanHex(look.background_color_2, first);
  return `linear-gradient(135deg, ${first} 0%, ${second} 100%)`;
}

export function formTextColor(look: FormLook): string {
  const first = cleanHex(look.background_color, "#ffffff");
  const second = look.background_color_2
    ? cleanHex(look.background_color_2, first)
    : first;
  const average = (luminance(first) + luminance(second)) / 2;
  return average < 0.45 ? "#ffffff" : "#191919";
}

export function formThemeStyle(look: FormLook): CSSProperties {
  const text = formTextColor(look);
  const primary = cleanHex(look.theme_color, "#191919");
  const style: Record<string, string> = {
    "--form-bg": formBackground(look),
    "--form-text": text,
    "--form-muted": withAlpha(text, 0.62),
    "--form-soft": withAlpha(text, 0.08),
    "--form-line": withAlpha(text, 0.26),
    "--form-primary": primary,
    "--form-primary-text": contrastColor(primary),
    "--form-error": isDarkColor(text) ? "#ffb4a8" : "#c4320a",
    "--form-font": FONT_STACKS[look.font_family] || FONT_STACKS.sans,
  };
  return style as CSSProperties;
}
