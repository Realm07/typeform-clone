export interface ThemePreset {
  id: string;
  name: string;
  background_color: string;
  background_color_2: string | null;
  theme_color: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "classic",
    name: "Classic",
    background_color: "#ffffff",
    background_color_2: null,
    theme_color: "#191919",
  },
  {
    id: "peach",
    name: "Peach",
    background_color: "#fff1e6",
    background_color_2: "#ffd9c0",
    theme_color: "#191919",
  },
  {
    id: "lavender",
    name: "Lavender",
    background_color: "#f3e8ff",
    background_color_2: "#ddd6fe",
    theme_color: "#6d28d9",
  },
  {
    id: "ocean",
    name: "Ocean",
    background_color: "#ecfeff",
    background_color_2: "#cffafe",
    theme_color: "#0e7490",
  },
  {
    id: "mint",
    name: "Mint",
    background_color: "#ecfdf5",
    background_color_2: "#d1fae5",
    theme_color: "#047857",
  },
  {
    id: "midnight",
    name: "Midnight",
    background_color: "#111827",
    background_color_2: "#1f2937",
    theme_color: "#f8fafc",
  },
];
