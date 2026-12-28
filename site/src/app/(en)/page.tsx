import { HomePage } from "@/components/HomePage";
import { en } from "@/i18n/en";
import { StructuredData } from "../site";

export default function Home() {
  return (
    <>
      <StructuredData copy={en} />
      <HomePage locale="en" />
    </>
  );
}
