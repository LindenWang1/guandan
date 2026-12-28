import type { Metadata } from "next";
import Link from "next/link";
import { PlayingCard } from "@/components/PlayingCard";
import { buttonClasses } from "@/components/ui/Button";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { hand } from "@/lib/cards";
import { fontVariables } from "./fonts";
import "./globals.css";

export { viewport } from "./site";
export const metadata: Metadata = { title: "Page not found | Guandan 掼蛋" };

const FOUR_JOKER_FOUR = hand("4s BJ 4h", "missing");
const LEANS = ["-rotate-8 translate-y-3", "", "rotate-8 translate-y-3"];

/** Shown for any address the site doesn't have. It can't know the visitor's language, so it speaks both. */
export default function GlobalNotFound() {
  return (
    <html lang="en" className={`${fontVariables.zh} antialiased`}>
      <body className="grain">
        <main className="lacquer flex min-h-dvh flex-col items-center justify-center px-5 py-16 text-center">
          <LocaleProvider locale="en">
            <div className="flex" aria-hidden="true">
              {FOUR_JOKER_FOUR.map((card, index) => (
                <PlayingCard key={card.id} card={card} size="xl" className={`-ml-6 first:ml-0 ${LEANS[index]}`} />
              ))}
            </div>
          </LocaleProvider>
          <h1 className="mt-14 text-title font-semibold">This page isn’t in the deck</h1>
          <p className="mt-4 text-lead text-text-muted">The address may be mistyped, or the page may have moved.</p>
          <p lang="zh-Hans" className="mt-1 text-body text-text-muted">
            这副牌里没有这一页，请检查网址，或返回首页。
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/" className={buttonClasses({ variant: "primary", size: "lg" })}>
              Go to the home page
            </Link>
            <Link href="/zh" lang="zh-Hans" className={buttonClasses({ variant: "secondary", size: "lg" })}>
              返回中文首页
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
