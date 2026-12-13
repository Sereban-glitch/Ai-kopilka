import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/toaster";
import { SITE_STATS } from "@/data/site-stats";

const SITE_URL = "https://aikopilka.pp.ua";
const fmt = (n: number) => new Intl.NumberFormat("ru-RU").format(n);

const sans = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin", "cyrillic"],
});

const mono = JetBrains_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "cyrillic"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": "/rss.xml",
    },
  },
  icons: {
    icon: "/favicon.svg",
    apple: "/apple-touch-icon.png",
  },
  verification: {
    google: "ctn0EsZMUsQ0TEYQt8So6j1a_WMAzUq7Entqd7chmsw",
  },
  title: "AI Копилка — бесплатный каталог материалов по ИИ",
  description:
    `${SITE_STATS.materials} практических материалов по ИИ: агенты, кодинг, API, локальные модели, сравнения моделей, курсы и проверяемые скидки. Полные тексты открыты сразу — без подписок, размытия и оплаты.`,
  keywords: [
    "ИИ",
    "искусственный интеллект",
    "AI агенты",
    "Claude Code",
    "Ollama",
    "OpenRouter",
    "локальные модели",
    "бесплатные курсы",
    "каталог",
  ],
  openGraph: {
    title: "AI Копилка — всё по ИИ бесплатно",
    description:
      `${SITE_STATS.materials} материалов, 7 разделов, ${fmt(SITE_STATS.words)} слов. Полные тексты открыты сразу.`,
    type: "website",
    url: SITE_URL,
    images: [
      {
        url: "/og-default.png",
        width: 1200,
        height: 630,
        alt: "AI Копилка — бесплатный каталог материалов по ИИ",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Копилка — всё по ИИ бесплатно",
    description:
      `${SITE_STATS.materials} материалов, 7 разделов, ${fmt(SITE_STATS.words)} слов. Полные тексты открыты сразу.`,
    images: ["/og-default.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body
        className={`${sans.variable} ${mono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
