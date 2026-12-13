"use client";

import { Mascot } from "page-mascot";

// Pixel me, beside the headline: the head follows the cursor, and a click gets a reaction.
// Built on page-mascot (MIT); the two sheets live in public/mascots.
export function HeroMascot() {
  return (
    <Mascot
      directions="/mascots/amaan-directions.webp"
      reactions="/mascots/amaan-reactions.webp"
      label="pixel Amaan"
      size={220}
      className="no-print size-[132px]! [image-rendering:pixelated] md:size-[200px]! lg:size-[240px]!"
    />
  );
}
