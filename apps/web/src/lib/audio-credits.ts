const yt = (name: string) => `https://commons.wikimedia.org/wiki/File:${name}`;

/** Записи двигунів, CC BY 3.0. Ми вирізали фрагменти, вирівняли гучність і змінюємо висоту тону. */
export const recordings = [
  { title: "BMW 335i with Fi Exhaust", author: "FiExhaust (YouTube)", page: yt("BMW_335i_with_Fi_Exhaust_-_engine_and_exhaust_sound_(YouTube_TCIx71tVSlo).opus") },
  { title: "Audi TT RS", author: "L’argus (YouTube)", page: yt("Audi_TT_RS_-_engine_and_exhaust_sound_(YouTube_4c7BUfLJOXk).opus") },
  { title: "BMW 330i with Armytrix exhaust", author: "ARMYTRIX OFFICIAL SECOND CHANNEL (YouTube)", page: yt("BMW_330i_with_Armytrix_exhaust_-_engine_and_exhaust_sound_(YouTube_5PH9A0be6o8).opus") },
];
