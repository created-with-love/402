const yt = (name: string) => `https://commons.wikimedia.org/wiki/File:${name}`;

/** Записи двигунів, CC BY 3.0. Ми вирізали фрагменти, вирівняли гучність і змінюємо висоту тону. */
export const recordings = [
  { title: "BMW 335i with Fi Exhaust", author: "FiExhaust (YouTube)", page: yt("BMW_335i_with_Fi_Exhaust_-_engine_and_exhaust_sound_(YouTube_TCIx71tVSlo).opus") },
  { title: "Audi TT RS", author: "L’argus (YouTube)", page: yt("Audi_TT_RS_-_engine_and_exhaust_sound_(YouTube_4c7BUfLJOXk).opus") },
  { title: "BMW 330i with Armytrix exhaust", author: "ARMYTRIX OFFICIAL SECOND CHANNEL (YouTube)", page: yt("BMW_330i_with_Armytrix_exhaust_-_engine_and_exhaust_sound_(YouTube_5PH9A0be6o8).opus") },
];

/** Натовп, Wikimedia Commons */
export const crowd = [
  { title: "F1 race crowd, applause, air horns", author: "WebbFilmsUK", license: "CC BY 4.0", page: yt("F1-Race-Crowd-Applause-Air-Horns.wav") },
  { title: "Football Austria vs. Sweden", author: "Work With Sounds / Torsten Nilsson", license: "CC BY 4.0", page: yt("WWS_FootballAustriavs.Sweden.ogg") },
  { title: "Wielerstadion Amsterdam, wielerwedstrijd", author: "Beeld en Geluid", license: "CC BY-SA 3.0", page: yt("Wielerstadion_Amsterdam,_algemene_sfeer_van_een_wielerwedstrijd_-_SoundCloud_-_Beeld_en_Geluid.ogg") },
  { title: "Applaus en juichen in de Kleine Doelenzaal", author: "Beeld en Geluid", license: "CC BY-SA 3.0", page: yt("Applaus_en_juichen_in_de_Kleine_Doelenzaal_-_SoundCloud_-_Beeld_en_Geluid.ogg") },
  { title: "Approx. 800 laughter only", author: "lonemonk", license: "CC BY 3.0", page: yt("72843_lonemonk_approx-800-laughter-only-1.wav") },
  { title: "Approx. 800 laughter and clapter", author: "lonemonk", license: "CC BY 3.0", page: yt("72844_lonemonk_approx-800-laughter-and-clapter-1.wav") },
  { title: "Applause after a concert", author: "Amada44", license: "CC0", page: yt("Sound_Effects_-_Applause_after_a_concert.ogg") },
  { title: "Large crowd, medium distance", author: "eguobyte", license: "CC0", page: yt("360703_eguobyte_large-crowd-medium-distance-stereo.wav") },
  { title: "Slow starting applause", author: "stephan", license: "Public domain", page: yt("Slow_starting_applause.ogg") },
];

/** House біля сцени на фініші. Вирізано по 32 такти, вирівняно гучність; файли в public/party. */
export const party = [
  { file: "deep", title: "Deep", author: "Lukas", license: "CC BY 3.0", page: yt("Lukas_-_Deep.ogg") },
  { file: "keys", title: "Lukas Keys", author: "Lukas", license: "CC BY 3.0", page: yt("Lukas_-_Lukas_Keys.mp3") },
  { file: "instrumental", title: "House Music Instrumental", author: "Antti Luode", license: "CC BY 3.0", page: yt("House_Music_Instrumental_(Antti_Luode).mp3") },
  { file: "waking-up", title: "Waking Up", author: "Audial", license: "CC BY-SA 3.0", page: yt("Audial_-_Waking_Up.ogg") },
  { file: "fly-high", title: "Fly High", author: "Casey", license: "CC BY-SA 3.0", page: yt("Casey_-_Fly_High.ogg") },
];

/** Адреса тексту ліцензії; CC0 і Public domain її не потребують. */
export const licenseUrl = (name: string) => {
  const [, kind, version] = /^CC (BY(?:-SA)?) ([\d.]+)$/.exec(name) ?? [];
  return kind && `https://creativecommons.org/licenses/${kind.toLowerCase()}/${version}/`;
};
