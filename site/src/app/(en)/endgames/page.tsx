import { EndgamesPage } from "@/components/endgames/EndgamesPage";
import { en } from "@/i18n/en";
import { metadataFor } from "../../site";

export const metadata = metadataFor(en, "/endgames", en.endgames.meta);

export default function Endgames() {
  return <EndgamesPage locale="en" />;
}
