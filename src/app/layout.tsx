import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title:
    "Ethiopian Engineers Employment and Professional Equity Movement | Petition Platform",
  description:
    "Official online petition and professional equity platform for Ethiopian engineering graduates.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
            <Link href="/" className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-xs font-bold tracking-wider text-white">
                EE
              </span>
              <div>
                <p className="text-sm font-bold leading-tight text-navy-900">
                  Ethiopian Engineers Employment &amp; Professional Equity Movement
                </p>
                <p className="text-xs text-slate-500">
                  National Engineering Advocacy Petition
                </p>
              </div>
            </Link>

            <nav className="flex items-center gap-4 text-sm font-medium">
              <Link
                href="/auth/login"
                className="text-slate-700 hover:text-navy-900"
              >
                Respondent Login
              </Link>
              <Link
                href="/admin/login"
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Admin Portal
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-slate-200 bg-white py-6 text-xs text-slate-500">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <p>
              &copy; 2026 Ethiopian Engineers Employment and
              Professional Equity Movement. All rights reserved.
            </p>
            <p>Confidentiality &amp; Data Protection Enforced</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
