import { HomePage } from "@/components/HomePage";
import { zh } from "@/i18n/zh";
import { StructuredData } from "../../site";

export default function ChineseHome() {
  return (
    <>
      <StructuredData copy={zh} />
      <HomePage locale="zh" />
    </>
  );
}
