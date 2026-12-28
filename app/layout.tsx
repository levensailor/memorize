import type { Metadata } from "next";
import { APP_NAME } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Fill-in-the-blank lyric study sessions from the Crutch songbook.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <div className="shell">
          <header className="topbar">
            <a className="brand" href="/">
              {APP_NAME}
            </a>
            <nav className="nav">
              <a href="/">Study</a>
              <a href="/progress">Progress</a>
            </nav>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
