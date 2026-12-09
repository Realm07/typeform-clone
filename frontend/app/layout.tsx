import type { Metadata, Viewport } from "next";
import { ToastProvider } from "@/components/shared/ToastProvider";
import "./globals.css";
import "./styles/dashboard.css";
import "./styles/builder.css";
import "./styles/filler.css";
import "./styles/results.css";

export const metadata: Metadata = {
  title: {
    default: "typeform — Build forms people love to answer",
    template: "%s · typeform",
  },
  description:
    "Create beautiful conversational forms, share them with anyone, and see every response.",
  applicationName: "typeform",
  openGraph: {
    title: "typeform — Build forms people love to answer",
    description:
      "Create beautiful conversational forms, share them with anyone, and see every response.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f6f4" },
    { media: "(prefers-color-scheme: dark)", color: "#0e0e10" },
  ],
};

const themeScript = `
(function () {
  try {
    var saved = localStorage.getItem("tf-theme");
    var theme = saved;
    if (!theme) {
      theme = window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    }
    document.documentElement.dataset.theme = theme;
  } catch (error) {
    document.documentElement.dataset.theme = "light";
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
