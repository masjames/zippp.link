import { OG_SIZE, renderOgImage } from "@/lib/og-image";
import { loadWording } from "@/lib/content";
import { makeT } from "@/lib/t";

export const alt = makeT(loadWording(), "en")("meta.ogAlt");
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
    return renderOgImage("en");
}
