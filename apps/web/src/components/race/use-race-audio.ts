import type { CatalogCar } from "@402/core";
import { useCallback, useEffect, useRef, useState } from "react";
import { Mixer, type PartyMusic } from "@/lib/engine-sound";
import { holdRadio } from "../radio";

export const VOLUME = 0.7;

/** Звук заїзду: мікшер створюється на першому старті, бо раніше браузер його не дозволить. */
export function useRaceAudio(sound: boolean) {
  const mixer = useRef<Mixer | null>(null);
  const party = useRef<PartyMusic | null>(null);
  const [noAudio, setNoAudio] = useState(false);

  useEffect(() => {
    holdRadio(true);
    return () => holdRadio(false);
  }, []);

  useEffect(() => {
    if (mixer.current) mixer.current.master.gain.value = sound ? VOLUME : 0;
  }, [sound]);

  // У схованій вкладці анімація стоїть, а звук грав би далі
  useEffect(() => {
    const onVisibility = () => void (document.hidden ? mixer.current?.ctx.suspend() : mixer.current?.ctx.resume());
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const prepare = async (cars: CatalogCar[]) => {
    if (noAudio) return;
    try {
      mixer.current ??= await Mixer.create(sound ? VOLUME : 0);
      await Promise.all(cars.map((c) => mixer.current?.load(c.engine)));
    } catch {
      mixer.current = null;
      setNoAudio(true);
    }
  };

  const close = useCallback(() => {
    void mixer.current?.ctx.close();
    mixer.current = null;
  }, []);

  return { mixer, party, noAudio, prepare, close };
}
