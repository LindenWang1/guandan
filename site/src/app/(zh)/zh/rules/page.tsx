import { RulesPage } from "@/components/rules/RulesPage";
import { zh } from "@/i18n/zh";
import { metadataFor } from "../../../site";

export const metadata = metadataFor(zh, "/rules", zh.rulesPage.meta);

export default function Rules() {
  return <RulesPage locale="zh" />;
}
