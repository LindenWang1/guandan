import share from "@/i18n/share.json";
import { shareImage, shareImageSize } from "../../../share-image";

export const alt = share.zh.endgames.alt;
export const size = shareImageSize;
export const contentType = "image/png";

export default function Image() {
  return shareImage(share.zh.endgames);
}
