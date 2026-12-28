import type { ReactNode } from "react";
import { en } from "@/i18n/en";
import { fontVariables } from "../fonts";
import { metadataFor, NoScriptReveal } from "../site";
import "lenis/dist/lenis.css";
import "../globals.css";

export { viewport } from "../site";
export const metadata = metadataFor(en, "/");

export default function EnglishLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${fontVariables.en} antialiased`}>
      <head>
        <NoScriptReveal />
      </head>
      <body className="grain min-h-dvh">{children}</body>
    </html>
  );
}
