import type { Metadata } from "next";
import { OffDuty } from "@/components/off-duty/off-duty";

const title = "Off duty — Amaan Shikalgar";
const description = "What Amaan listens to. Pick a kind of music and a record goes on.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/off-duty" },
  openGraph: {
    title,
    description,
    type: "website",
    url: "/off-duty",
    images: [{ url: "/og.jpg", width: 1200, height: 630, type: "image/jpeg" }],
  },
};

export default function OffDutyPage() {
  return <OffDuty />;
}
