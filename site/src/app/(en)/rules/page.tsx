import { RulesPage } from "@/components/rules/RulesPage";
import { en } from "@/i18n/en";
import { metadataFor } from "../../site";

export const metadata = metadataFor(en, "/rules", en.rulesPage.meta);

export default function Rules() {
  return <RulesPage locale="en" />;
}
