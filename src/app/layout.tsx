import type { Metadata } from "next";
import { Unbounded, Onest } from "next/font/google";
import { Toaster } from "react-hot-toast";
import "./globals.css";

// Дисплейный шрифт — заголовки, логотип (широкий, "брендовый")
const display = Unbounded({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-display",
});

// Основной шрифт — текст, интерфейс
const body = Onest({
  subsets: ["latin", "cyrillic"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "CaspiFish — цифровой порт рыбной отрасли Каспия",
  description:
    "Соединяем рыбаков, инспекторов и покупателей Каспийского региона: AI-проверка лицензий, контроль квот, трейсабилити улова и умные уведомления.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className={`${display.variable} ${body.variable}`}>
      <body className="font-sans">
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "rgba(7, 32, 54, 0.92)",
              color: "#ecfdfa",
              border: "1px solid rgba(255,255,255,0.15)",
              backdropFilter: "blur(12px)",
            },
          }}
        />
      </body>
    </html>
  );
}
