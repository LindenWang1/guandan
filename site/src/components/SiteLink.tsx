"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentPropsWithRef } from "react";
import { type Locale, useCopy } from "@/i18n/LocaleProvider";
import { pageOf, pathIn } from "@/i18n/paths";

type SiteLinkProps = Omit<ComponentPropsWithRef<"a">, "href"> & {
  /** A page such as "/rules", or a section of the home page such as "#ai". */
  to: string;
};

/** A link within the site that stays in the reader's language and finds home sections from any page. */
export function SiteLink({ to, ...rest }: SiteLinkProps) {
  const { locale } = useCopy();
  const page = pageOf(usePathname());
  const isSection = to.startsWith("#");
  if (isSection && page === "/") return <a href={to} {...rest} />;
  const home = pathIn(locale as Locale, "/");
  return <Link href={isSection ? `${home}${to}` : pathIn(locale as Locale, to)} {...rest} />;
}
