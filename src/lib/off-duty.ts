// Everything on the Off duty page (/off-duty). Pictures live in public/off-duty, named after each slug.
//
// To add an album: put its square cover at public/off-duty/albums/<slug>.webp and add a line below.
// "preview" is Apple's own 30-second clip of the song, from https://itunes.apple.com/lookup?id=<album id>&entity=song
// To add a game: it needs <slug>-cover, -side, -hero and -logo in public/off-duty/games.

export type Album = { slug: string; title: string; artist: string; link: string; song: string; preview: string };
export type Genre = { name: string; albums: Album[] };
export type Game = { slug: string; name: string; console: 4 | 5; link: string };

// Placeholder picks until Amaan sends his own.
export const genres: Genre[] = [
  {
    name: "Late night",
    albums: [
      { slug: "random-access-memories", title: "Random Access Memories", artist: "Daft Punk", link: "https://music.apple.com/in/album/random-access-memories/617154241", song: "Get Lucky", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/57/a5/85/57a585aa-f1bc-7619-881b-f8a04a5541d5/mzaf_6906185026678279401.plus.aac.p.m4a" },
      { slug: "after-hours", title: "After Hours", artist: "The Weeknd", link: "https://music.apple.com/in/album/after-hours/1499385848", song: "Blinding Lights", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/0c/c5/03/0cc503b5-9299-b207-a13c-ba5358733c56/mzaf_18217607061023109918.plus.aac.p.m4a" },
      { slug: "ballads-1", title: "BALLADS 1", artist: "Joji", link: "https://music.apple.com/in/album/ballads-1/6836326995", song: "SLOW DANCING IN THE DARK", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/e3/73/81/e37381e3-23f4-caaa-42cc-44a54c83962f/mzaf_11759626948546127311.plus.aac.p.m4a" },
      { slug: "starboy", title: "Starboy", artist: "The Weeknd", link: "https://music.apple.com/in/album/starboy/1440870373", song: "Starboy", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/11/71/d6/1171d6ad-3c96-e027-2af6-58028426588c/mzaf_15137631797407745471.plus.aac.p.m4a" },
      { slug: "born-to-die", title: "Born to Die", artist: "Lana Del Rey", link: "https://music.apple.com/us/album/born-to-die/1779781213", song: "Summertime Sadness", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/08/f4/61/08f46178-2df7-679a-e80f-57da39d295dd/mzaf_11510564963570876698.plus.aac.p.m4a" },
      { slug: "xx", title: "xx", artist: "The xx", link: "https://music.apple.com/us/album/xx/1850810462", song: "Intro", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/4a/1d/e9/4a1de930-f0f2-484c-eea9-7d46bcd89de8/mzaf_11582686532983847296.plus.aac.p.m4a" },
    ],
  },
  {
    name: "Hip-hop",
    albums: [
      { slug: "damn", title: "DAMN.", artist: "Kendrick Lamar", link: "https://music.apple.com/in/album/damn/1440881722", song: "HUMBLE.", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/1f/2e/37/1f2e37be-bdd0-d770-6ea4-091011a6aade/mzaf_2360827885900940865.plus.aac.p.m4a" },
      { slug: "astroworld", title: "ASTROWORLD", artist: "Travis Scott", link: "https://music.apple.com/in/album/astroworld/1421658111", song: "SICKO MODE", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/d3/91/a1/d391a141-256f-726f-9da1-8aa4e42b3236/mzaf_17761183103753218003.plus.aac.p.m4a" },
      { slug: "graduation", title: "Graduation", artist: "Kanye West", link: "https://music.apple.com/in/album/graduation/1442845779", song: "Stronger", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/9e/cc/69/9ecc6918-a8dc-354f-909f-ccc20a0a7a33/mzaf_7863921970418240507.plus.aac.p.m4a" },
      { slug: "take-care", title: "Take Care", artist: "Drake", link: "https://music.apple.com/in/album/take-care-deluxe-version/1440745498", song: "Headlines", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/c0/e4/dc/c0e4dc7c-6cfc-4609-5128-a819087bf8cc/mzaf_1788047019579219846.plus.aac.p.m4a" },
      { slug: "kohinoor", title: "Kohinoor", artist: "DIVINE", link: "https://music.apple.com/in/album/kohinoor/1481977846", song: "Kohinoor", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/3f/22/4a/3f224a77-6500-b898-d6ad-942a21d5ce61/mzaf_10646169288489533529.plus.aac.p.m4a" },
      { slug: "the-eminem-show", title: "The Eminem Show", artist: "Eminem", link: "https://music.apple.com/in/album/the-eminem-show/1440821542", song: "Without Me", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/60/7d/60/607d6038-10dd-1d8d-83c7-c7029e709da3/mzaf_13336706630570276296.plus.aac.p.m4a" },
      { slug: "heroes-villains", title: "HEROES & VILLAINS", artist: "Metro Boomin", link: "https://music.apple.com/us/album/heroes-villains/1657583857", song: "Superhero (Heroes & Villains)", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/f9/ae/6a/f9ae6a68-7565-dc7b-185e-a0ce43a9311e/mzaf_12054312603935333621.plus.aac.p.m4a" },
    ],
  },
  {
    name: "Indie",
    albums: [
      { slug: "am", title: "AM", artist: "Arctic Monkeys", link: "https://music.apple.com/in/album/am/663097964", song: "Do I Wanna Know?", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/71/cb/ba/71cbbaa1-016b-0e73-dfc2-9f4ede9ddfc0/mzaf_16266777024198047150.plus.aac.p.m4a" },
      { slug: "parachutes", title: "Parachutes", artist: "Coldplay", link: "https://music.apple.com/in/album/parachutes/1122782080", song: "Yellow", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/66/f3/1a/66f31a76-a6ed-cb4c-f353-23310a7ae9a8/mzaf_10593596652344378873.plus.aac.p.m4a" },
      { slug: "salad-days", title: "Salad Days", artist: "Mac DeMarco", link: "https://music.apple.com/in/album/salad-days/6789834398", song: "Chamber Of Reflection", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/6e/8b/6b/6e8b6b9d-0881-6810-11d9-fa081cf37d81/mzaf_15689875906597339969.plus.aac.p.m4a" },
      { slug: "aalas-ka-pedh", title: "Aalas Ka Pedh", artist: "The Local Train", link: "https://music.apple.com/in/album/aalas-ka-pedh/1710464344", song: "Choo Lo", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/54/eb/24/54eb2491-8858-bcbe-efe4-0c74ffd60dd0/mzaf_4910576119017201720.plus.aac.p.m4a" },
      { slug: "cold-mess", title: "cold/mess", artist: "Prateek Kuhad", link: "https://music.apple.com/in/album/cold-mess/1534546275", song: "cold/mess", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/b8/2d/80/b82d801a-1d64-d71f-ee8c-051757cdf53b/mzaf_16275896633706250850.plus.aac.p.m4a" },
      { slug: "joy-of-little-things", title: "Joy of Little Things", artist: "When Chai Met Toast", link: "https://music.apple.com/in/album/joy-of-little-things-single/6803473168", song: "Firefly", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/e9/e1/16/e9e11690-9dac-58a6-2bea-8c87dd90e588/mzaf_16012542341165913801.plus.aac.p.m4a" },
      { slug: "demon-days", title: "Demon Days", artist: "Gorillaz", link: "https://music.apple.com/in/album/demon-days/850571319", song: "Intro", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/be/ed/93/beed93fc-6131-b9d8-40ef-84552ce7dc28/mzaf_13432641744225963340.plus.aac.p.m4a" },
    ],
  },
  {
    name: "Bollywood",
    albums: [
      { slug: "rockstar", title: "Rockstar", artist: "A.R. Rahman", link: "https://music.apple.com/in/album/rockstar-original-motion-picture-soundtrack/1123241840", song: "Kun Faya Kun", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ce/72/5e/ce725e63-6977-b281-3766-fff46d6e0c07/mzaf_7464998292185183397.plus.aac.p.m4a" },
      { slug: "tamasha", title: "Tamasha", artist: "A.R. Rahman", link: "https://music.apple.com/in/album/tamasha-original-motion-picture-soundtrack/1071074537", song: "Agar Tum Saath Ho", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/75/a8/7d/75a87dcc-5b69-795d-7dcc-27d1c728f31f/mzaf_18055325784732588932.plus.aac.p.m4a" },
      { slug: "yeh-jawaani-hai-deewani", title: "Yeh Jawaani Hai Deewani", artist: "Pritam", link: "https://music.apple.com/in/album/yeh-jawaani-hai-deewani-original-motion-picture-soundtrack/1070912669", song: "Kabira", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/e2/06/19/e2061998-6444-5c5b-5bfc-a149c55e2e2e/mzaf_10494977375651598168.plus.aac.p.m4a" },
      { slug: "aashiqui-2", title: "Aashiqui 2", artist: "Mithoon", link: "https://music.apple.com/in/album/aashiqui-2-original-motion-picture-soundtrack/1073359412", song: "Tum Hi Ho", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/3a/8c/9b/3a8c9b0b-2def-750a-f615-1555bf941edf/mzaf_17229496441442805917.plus.aac.p.m4a" },
      { slug: "dil-chahta-hai", title: "Dil Chahta Hai", artist: "Shankar Ehsaan Loy", link: "https://music.apple.com/in/album/dil-chahta-hai-original-motion-picture-soundtrack/1138970371", song: "Dil Chahta Hai", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/fa/b7/81/fab78119-a64d-011b-7b12-86cec93956ff/mzaf_6150515912782371702.plus.aac.p.m4a" },
      { slug: "delhi-6", title: "Delhi 6", artist: "A.R. Rahman", link: "https://music.apple.com/in/album/delhi-6-original-motion-picture-soundtrack/1131692049", song: "Masakali", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/13/52/f0/1352f0b6-32c1-9333-89f0-6c6b291d4399/mzaf_2759395075577371419.plus.aac.p.m4a" },
      { slug: "zindagi-na-milegi-dobara", title: "Zindagi Na Milegi Dobara", artist: "Shankar Ehsaan Loy", link: "https://music.apple.com/in/album/zindagi-na-milegi-dobara-original-motion-picture-soundtrack/1116365471", song: "Khaabon Ke Parinday", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/a6/04/41/a604411e-ee76-44a2-2573-4a88e2766920/mzaf_5818575573709889759.plus.aac.p.m4a" },
      { slug: "barfi", title: "Barfi", artist: "Pritam", link: "https://music.apple.com/in/album/barfi-original-motion-picture-soundtrack/554640982", song: "Phir Le Aya Dil", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/04/19/2c/04192c05-4e74-93d4-a0d1-b6cf8470b24a/mzaf_13543998043313054487.plus.aac.p.m4a" },
    ],
  },
];

// Not on the page at the moment: kept for the games section that comes next.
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
