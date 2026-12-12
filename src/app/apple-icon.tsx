import { iconArt } from "./icon-art";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// iOS rounds the corners itself, so this one is square.
export default function AppleIcon() {
  return iconArt(180, 0);
}
