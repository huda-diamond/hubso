// The root layout: the HTML around every page. It sets the page title and loads the styles.
import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import "./globals.css";

// Inter for text and Geist Mono for file numbers and tool names. next/font serves them from this app.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  title: "Hubso",
  description: "Warns a Hargeisa notary before signing if a plot was already sold through another office.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${geistMono.variable}`}>
      {/* suppressHydrationWarning: browser extensions (for example ColorZilla) add attributes to <body> before React loads. */}
      <body className="bg-[#050509] font-sans text-slate-100 antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
