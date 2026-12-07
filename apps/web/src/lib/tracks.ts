export interface RadioTrack {
  title: string;
  artist: string;
  src: string;
}

/** Kevin MacLeod (incompetech.com), CC BY 4.0 */
export const tracks: RadioTrack[] = [
  "Chill Wave",
  "Exhilarate",
  "Voltaic",
  "Metalmania",
  "Latin Industries",
  "Ready Aim Fire",
  "Furious Freak",
  "Summon the Rawk",
  "Blown Away",
].map((title) => ({ title, artist: "Kevin MacLeod", src: `/music/${title.toLowerCase().replaceAll(" ", "-")}.m4a` }));
