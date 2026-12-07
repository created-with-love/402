const yt = (name: string) => `https://commons.wikimedia.org/wiki/File:${name}`;

/** Записи двигунів, CC BY 3.0. Ми вирізали фрагменти, вирівняли гучність і змінюємо висоту тону. */
export const recordings = [
  { title: "BMW 335i with Fi Exhaust", author: "FiExhaust (YouTube)", page: yt("BMW_335i_with_Fi_Exhaust_-_engine_and_exhaust_sound_(YouTube_TCIx71tVSlo).opus") },
  { title: "Audi TT RS", author: "L’argus (YouTube)", page: yt("Audi_TT_RS_-_engine_and_exhaust_sound_(YouTube_4c7BUfLJOXk).opus") },
  { title: "BMW 330i with Armytrix exhaust", author: "ARMYTRIX OFFICIAL SECOND CHANNEL (YouTube)", page: yt("BMW_330i_with_Armytrix_exhaust_-_engine_and_exhaust_sound_(YouTube_5PH9A0be6o8).opus") },
];

/** Натовп: Public domain і CC0, автори не вимагають підпису, але заслуговують. */
export const crowd = [
  { title: "Slow starting applause", author: "stephan, Public domain", page: yt("Slow_starting_applause.ogg") },
  { title: "Hurray", author: "starlite, Public domain", page: yt("Hurray.ogg") },
  { title: "Ohhh ahhh", author: "starlite, Public domain", page: yt("Ohhh_ahhh.ogg") },
  { title: "Large crowd, medium distance", author: "eguobyte, CC0", page: yt("360703_eguobyte_large-crowd-medium-distance-stereo.wav") },
];
