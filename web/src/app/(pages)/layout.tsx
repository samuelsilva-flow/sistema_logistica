import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

import { getSessionUserData } from "@/lib/user";

/**
 * Load Inter font from Google Fonts
 * Weights: 400 (normal), 500 (medium), 600 (semibold), 700 (bold)
 */
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: `${process.env.NEXT_PUBLIC_TITLE} | ${process.env.NEXT_PUBLIC_SUBTITLE}`,
  description: process.env.NEXT_PUBLIC_DESCRIPTION,
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // const userData = await getSessionUserData();

  return (
    <html lang="en" className={inter.variable}>
      <body className={inter.className}>{children}</body>
    </html>
  );
}
