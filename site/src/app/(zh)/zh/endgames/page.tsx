import { EndgamesPage } from "@/components/endgames/EndgamesPage";
import { zh } from "@/i18n/zh";
import { metadataFor } from "../../../site";

export const metadata = metadataFor(zh, "/endgames", zh.endgames.meta);

export default function Endgames() {
  return <EndgamesPage locale="zh" />;
}
