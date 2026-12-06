import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CET (Cold Emailing Tool) | Outreach for Indian Startups",
  description:
    "Mapped-inspired cold outreach tool built for discovering founders at top startups in India, ranking commonalities, verifying domain MX patterns, and reviewing personalized outreach.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#f3f5f8] text-[#14171c] antialiased">
        {children}
      </body>
    </html>
  );
}
