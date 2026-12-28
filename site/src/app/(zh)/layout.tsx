import type { ReactNode } from "react";
import { zh } from "@/i18n/zh";
import { fontVariables } from "../fonts";
import { metadataFor, NoScriptReveal } from "../site";
import "lenis/dist/lenis.css";
import "../globals.css";

export { viewport } from "../site";
export const metadata = metadataFor(zh, "/");

export default function ChineseLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-Hans" className={`${fontVariables.zh} antialiased`}>
      <head>
        <NoScriptReveal />
      </head>
      <body className="grain min-h-dvh">{children}</body>
    </html>
  );
}
