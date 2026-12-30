// Everything on the Off duty page (/off-duty). Pictures live in public/off-duty, named after each slug.
//
// To add an album: put its square cover at public/off-duty/albums/<slug>.webp and add a line below.
// To add a game: it needs <slug>-cover, -side, -hero and -logo in public/off-duty/games.

export type Album = { slug: string; title: string; artist: string; link: string };
export type Genre = { name: string; albums: Album[] };
export type Game = { slug: string; name: string; console: 4 | 5; link: string };

// Placeholder picks until Amaan sends his own.
export const genres: Genre[] = [
  {
    name: "Late night",
    albums: [
      { slug: "random-access-memories", title: "Random Access Memories", artist: "Daft Punk", link: "https://music.apple.com/in/album/random-access-memories/617154241" },
      { slug: "after-hours", title: "After Hours", artist: "The Weeknd", link: "https://music.apple.com/in/album/after-hours/1499385848" },
      { slug: "ballads-1", title: "BALLADS 1", artist: "Joji", link: "https://music.apple.com/in/album/ballads-1/6836326995" },
      { slug: "starboy", title: "Starboy", artist: "The Weeknd", link: "https://music.apple.com/in/album/starboy/1440870373" },
      { slug: "born-to-die", title: "Born to Die", artist: "Lana Del Rey", link: "https://music.apple.com/us/album/born-to-die/1779781213" },
      { slug: "xx", title: "xx", artist: "The xx", link: "https://music.apple.com/us/album/xx/1850810462" },
    ],
  },
  {
    name: "Hip-hop",
    albums: [
      { slug: "damn", title: "DAMN.", artist: "Kendrick Lamar", link: "https://music.apple.com/in/album/damn/1440881722" },
      { slug: "astroworld", title: "ASTROWORLD", artist: "Travis Scott", link: "https://music.apple.com/in/album/astroworld/1421658111" },
      { slug: "graduation", title: "Graduation", artist: "Kanye West", link: "https://music.apple.com/in/album/graduation/1442845779" },
      { slug: "take-care", title: "Take Care", artist: "Drake", link: "https://music.apple.com/in/album/take-care-deluxe-version/1440745498" },
      { slug: "kohinoor", title: "Kohinoor", artist: "DIVINE", link: "https://music.apple.com/in/album/kohinoor/1481977846" },
      { slug: "the-eminem-show", title: "The Eminem Show", artist: "Eminem", link: "https://music.apple.com/in/album/the-eminem-show/1440821542" },
      { slug: "heroes-villains", title: "HEROES & VILLAINS", artist: "Metro Boomin", link: "https://music.apple.com/us/album/heroes-villains/1657583857" },
    ],
  },
  {
    name: "Indie",
    albums: [
      { slug: "am", title: "AM", artist: "Arctic Monkeys", link: "https://music.apple.com/in/album/am/663097964" },
      { slug: "parachutes", title: "Parachutes", artist: "Coldplay", link: "https://music.apple.com/in/album/parachutes/1122782080" },
      { slug: "salad-days", title: "Salad Days", artist: "Mac DeMarco", link: "https://music.apple.com/in/album/salad-days/6789834398" },
      { slug: "aalas-ka-pedh", title: "Aalas Ka Pedh", artist: "The Local Train", link: "https://music.apple.com/in/album/aalas-ka-pedh/1710464344" },
      { slug: "cold-mess", title: "cold/mess", artist: "Prateek Kuhad", link: "https://music.apple.com/in/album/cold-mess/1534546275" },
      { slug: "joy-of-little-things", title: "Joy of Little Things", artist: "When Chai Met Toast", link: "https://music.apple.com/in/album/joy-of-little-things-single/6803473168" },
      { slug: "demon-days", title: "Demon Days", artist: "Gorillaz", link: "https://music.apple.com/in/album/demon-days/850571319" },
    ],
  },
  {
    name: "Bollywood",
    albums: [
      { slug: "rockstar", title: "Rockstar", artist: "A.R. Rahman", link: "https://music.apple.com/in/album/rockstar-original-motion-picture-soundtrack/1123241840" },
      { slug: "tamasha", title: "Tamasha", artist: "A.R. Rahman", link: "https://music.apple.com/in/album/tamasha-original-motion-picture-soundtrack/1071074537" },
      { slug: "yeh-jawaani-hai-deewani", title: "Yeh Jawaani Hai Deewani", artist: "Pritam", link: "https://music.apple.com/in/album/yeh-jawaani-hai-deewani-original-motion-picture-soundtrack/1070912669" },
      { slug: "aashiqui-2", title: "Aashiqui 2", artist: "Mithoon", link: "https://music.apple.com/in/album/aashiqui-2-original-motion-picture-soundtrack/1073359412" },
      { slug: "dil-chahta-hai", title: "Dil Chahta Hai", artist: "Shankar Ehsaan Loy", link: "https://music.apple.com/in/album/dil-chahta-hai-original-motion-picture-soundtrack/1138970371" },
      { slug: "delhi-6", title: "Delhi 6", artist: "A.R. Rahman", link: "https://music.apple.com/in/album/delhi-6-original-motion-picture-soundtrack/1131692049" },
      { slug: "zindagi-na-milegi-dobara", title: "Zindagi Na Milegi Dobara", artist: "Shankar Ehsaan Loy", link: "https://music.apple.com/in/album/zindagi-na-milegi-dobara-original-motion-picture-soundtrack/1116365471" },
      { slug: "barfi", title: "Barfi", artist: "Pritam", link: "https://music.apple.com/in/album/barfi-original-motion-picture-soundtrack/554640982" },
    ],
  },
];

// Twelve to a shelf, left to right, top shelf first.
export const games: Game[] = [
  { slug: "grand-theft-auto-vi", name: "Grand Theft Auto VI", console: 5, link: "https://store.playstation.com/en-in/product/EP1004-PPSA01547_00-GTAVISTANDARD001" },
  { slug: "red-dead-redemption-2", name: "Red Dead Redemption 2", console: 4, link: "https://store.steampowered.com/app/1174180/" },
  { slug: "god-of-war", name: "God of War", console: 4, link: "https://store.steampowered.com/app/1593500/" },
  { slug: "the-last-of-us-part-i", name: "The Last of Us Part I", console: 5, link: "https://store.steampowered.com/app/1888930/" },
  { slug: "spider-man-2", name: "Spider-Man 2", console: 5, link: "https://store.steampowered.com/app/2651280/" },
  { slug: "ghost-of-tsushima", name: "Ghost of Tsushima", console: 5, link: "https://store.steampowered.com/app/2215430/" },
  { slug: "cyberpunk-2077", name: "Cyberpunk 2077", console: 5, link: "https://store.steampowered.com/app/1091500/" },
  { slug: "the-witcher-3", name: "The Witcher 3", console: 5, link: "https://store.steampowered.com/app/292030/" },
  { slug: "ghost-of-yotei", name: "Ghost of Yōtei", console: 5, link: "https://store.playstation.com/en-in/product/UP9000-PPSA26344_00-GHOST2CE00000000" },
  { slug: "batman-arkham-knight", name: "Batman: Arkham Knight", console: 4, link: "https://store.steampowered.com/app/208650/" },
  { slug: "grand-theft-auto-v", name: "Grand Theft Auto V", console: 5, link: "https://store.steampowered.com/app/271590/" },
  { slug: "uncharted", name: "Uncharted", console: 5, link: "https://store.steampowered.com/app/1659420/" },
  { slug: "assassins-creed-odyssey", name: "Assassin's Creed Odyssey", console: 4, link: "https://store.steampowered.com/app/812140/" },
  { slug: "horizon-zero-dawn", name: "Horizon Zero Dawn", console: 4, link: "https://store.steampowered.com/app/1151640/" },
  { slug: "detroit-become-human", name: "Detroit: Become Human", console: 4, link: "https://store.steampowered.com/app/1222140/" },
  { slug: "death-stranding-2", name: "Death Stranding 2", console: 5, link: "https://store.steampowered.com/app/3280350/" },
  { slug: "hogwarts-legacy", name: "Hogwarts Legacy", console: 5, link: "https://store.steampowered.com/app/990080/" },
  { slug: "resident-evil-village", name: "Resident Evil Village", console: 5, link: "https://store.steampowered.com/app/1196590/" },
  { slug: "lies-of-p", name: "Lies of P", console: 5, link: "https://store.steampowered.com/app/1627720/" },
  { slug: "it-takes-two", name: "It Takes Two", console: 5, link: "https://store.steampowered.com/app/1426210/" },
  { slug: "days-gone", name: "Days Gone", console: 4, link: "https://store.steampowered.com/app/1259420/" },
  { slug: "miles-morales", name: "Miles Morales", console: 5, link: "https://store.steampowered.com/app/1817190/" },
  { slug: "mafia-the-old-country", name: "Mafia: The Old Country", console: 5, link: "https://store.steampowered.com/app/1941540/" },
  { slug: "ea-fc-26", name: "EA FC 26", console: 5, link: "https://store.steampowered.com/app/3405690/" },
];
