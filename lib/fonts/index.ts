import { Inter } from "next/font/google";
import localFont from "next/font/local";

/** Font của website (có đủ dấu tiếng Việt), giấy phép ở `app/fonts/font-licenses.txt`. */
export const displayFont = localFont({
  variable: "--font-display",
  display: "swap",
  src: [
    { path: "../../app/fonts/dv-serif.woff2", weight: "400", style: "normal" },
    { path: "../../app/fonts/dv-serif-italic.woff2", weight: "400", style: "italic" },
  ],
});

export const siteSans = localFont({
  variable: "--font-sans",
  display: "swap",
  src: [
    { path: "../../app/fonts/dv-sans.woff2", weight: "400", style: "normal" },
    { path: "../../app/fonts/dv-sans-bold.woff2", weight: "600 900", style: "normal" },
  ],
});

export const adminSans = Inter({ subsets: ["latin", "vietnamese"], variable: "--font-sans" });
