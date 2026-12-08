"use client";

import { type CatalogCar, type Launch, Run, type Stage, TICK } from "@402/core";
import { useEffect, useRef, useState } from "react";
import { title } from "@/lib/car";
import { coast, pace } from "@/lib/coast";
import { EngineSound, Mixer } from "@/lib/engine-sound";
import { type Look, loudness } from "@/lib/look";
import { useTr } from "./i18n";
import { Scene, type TrackCar } from "./scene";

const W = 720;
const H = 900;
const SCENE = { y: 170, h: 520 };
/** Скільки секунд заїзду показати до фінішу і скільки тривати ролику після нього */
const BEFORE = 3.2;
const AFTER = 3.5;
const TYPES = ["video/mp4;codecs=avc1.42E01F,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];

interface Props {
  /** 0 це ролик без звуку */
  volume: number;
  cars: CatalogCar[];
  stages: readonly Stage[];
  looks: readonly (Look | null)[];
  colors: readonly string[];
  runs: Run[];
  /** Реакція кожного, с */
  offsets: readonly [number, number];
  headline: string;
  won: boolean;
  onClose: () => void;
}

/** Повтор фінішу знімається просто в браузері вже після заїзду, тож саму гру запис не сповільнює. */
export function FinishVideo({ volume, cars, stages, looks, colors, runs, offsets, headline, won, onClose }: Props) {
  const tr = useTr();
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [file, setFile] = useState<{ file: File; url: string } | null>(null);
  const [state, setState] = useState<"rec" | "done" | "failed">("rec");
  const [take, setTake] = useState(0);
  // Батько перемальовується, а ролик знімає те, що було під час відкриття
  const [shot] = useState({ cars, stages, looks, colors, offsets, headline, won, volume, runs: runs.map((r) => ({ launch: r.launch as Launch, weather: r.weather, result: r.result() })) });

  useEffect(() => dialog.current?.showModal(), []);
  useEffect(() => () => void (file && URL.revokeObjectURL(file.url)), [file]);

  useEffect(() => {
    const el = canvas.current!;
    const g = el.getContext("2d", { alpha: false })!;
    const style = getComputedStyle(el);
    const palette = shot.colors.map((c) => style.getPropertyValue(c.slice(4, -1)).trim());
    const display = style.getPropertyValue("--font-exo") || "system-ui";
    const body = style.getPropertyValue("--font-manrope") || "system-ui";
    const totals = shot.runs.map((r, i) => r.result.quarterMile + shot.offsets[i]);
    const replay = shot.runs.map((r, i) => new Run(shot.cars[i], r.launch, r.weather));
    const stageCanvas = document.createElement("canvas");
    const scene = new Scene(stageCanvas, matchMedia("(prefers-reduced-motion: reduce)").matches, { w: W, h: SCENE.h });
    let stopped = false;
    let raf = 0;
    let mixer: Mixer | null = null;
    let sounds: EngineSound[] = [];
    let recorder: MediaRecorder | null = null;
    let keep = false;

    const fail = () => {
      if (stopped) return;
      setState("failed");
      cleanup();
    };
    const cleanup = () => {
      stopped = true;
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onHidden);
      if (recorder?.state === "recording") recorder.stop();
      sounds.forEach((s) => s.stop(0.02));
      const old = mixer;
      setTimeout(() => void old?.ctx.close(), 400);
    };
    // У схованій вкладці браузер не малює: ролик вийшов би рваним
    const onHidden = () => document.hidden && fail();

    const advance = (t: number) =>
      replay.map((run, i): TrackCar & { rpm: number } => {
        const at = t - shot.offsets[i];
        const ticks = shot.runs[i].result.shiftTicks;
        while (!run.finished && run.state.tick * TICK < at) {
          if (run.state.tick === ticks[run.shiftTicks.length]) run.shiftUp();
          run.step(false);
        }
        const { state: s } = run;
        return run.finished ? coast(run, at - s.tick * TICK) : { kmh: s.v * 3.6, rpm: s.rpm, gear: s.gear + 1, x: s.x, spin: s.wheelspin };
      });

    const text = (value: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "left", max = W - 56) => {
      g.font = font;
      g.fillStyle = color;
      g.textAlign = align;
      g.fillText(value, x, y, max);
    };

    const paint = (cars: TrackCar[], over: boolean, now: number) => {
      scene.draw({ cars: shot.cars, stages: shot.stages, looks: shot.looks, weather: shot.runs[0].weather, state: cars, demo: true, confetti: shot.won, tr, colors: palette }, now);
      g.fillStyle = "#08090c";
      g.fillRect(0, 0, W, H);
      g.drawImage(stageCanvas, 0, SCENE.y);
      text(over ? shot.headline.toUpperCase() : tr("402 МЕТРИ", "402 METRES"), 28, 98, `italic 800 76px ${display}`, over ? "#ff5a1f" : "#f3f4f8");
      text(over ? `${tr("Відрив", "Margin")} ${Math.abs(totals[0] - totals[1]).toFixed(2)} ${tr("с", "s")}` : tr("Останні метри вирішують", "It all comes down to this"), 30, 142, `600 26px ${body}`, "#b4bac8");
      shot.cars.forEach((car, i) => {
        const y = 746 + i * 58;
        g.fillStyle = palette[i];
        g.fillRect(28, y - 31, 8, 40);
        text(shot.looks[i]?.name ? `${shot.looks[i].name}, ${title(car)}` : title(car), 52, y, `700 30px ${body}`, "#f3f4f8", "left", 450);
        text(over ? `${totals[i].toFixed(2)} ${tr("с", "s")}` : `${cars[i].kmh.toFixed(0)} ${tr("км/год", "km/h")}`, W - 28, y, `italic 800 38px ${display}`, "#f3f4f8", "right", 190);
      });
      text("drag-402.vercel.app", 28, 874, `700 22px ${body}`, "#ff5a1f");
      text(tr("Звук моторів: CC BY 3.0, автори на /credits", "Engine sounds: CC BY 3.0, authors at /credits"), W - 28, 874, `500 15px ${body}`, "#9aa1b2", "right", 360);
    };

    async function film() {
      const type = typeof MediaRecorder === "undefined" || !el.captureStream ? undefined : TYPES.find((t) => MediaRecorder.isTypeSupported(t));
      if (!type) return fail();
      if (shot.volume) {
        // Без звуку ролик теж годиться
        mixer = await Mixer.create(shot.volume).catch(() => null);
        if (mixer) await Promise.all(shot.cars.map((c) => mixer!.load(c.engine))).catch(() => {});
      }
      // Браузер не дозволив звук: німа доріжка могла б зупинити запис
      if (mixer && mixer.ctx.state !== "running") {
        void mixer.ctx.close();
        mixer = null;
      }
      await document.fonts.ready;
      if (stopped) return void mixer?.ctx.close();

      let t = Math.max(0, Math.min(...totals) - BEFORE);
      paint(advance(t), false, performance.now() / 1000);
      const stream = el.captureStream(30);
      if (mixer) {
        const tap = mixer.ctx.createMediaStreamDestination();
        mixer.out.connect(tap);
        stream.addTrack(tap.stream.getAudioTracks()[0]);
        sounds = shot.cars.map((c, i) => new EngineSound(mixer!, c.engine, i ? 0.5 : -0.2, i ? 0.35 : 1, loudness(shot.looks[i], shot.stages[i])));
      }
      const chunks: Blob[] = [];
      recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 4_000_000 });
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      recorder.onerror = fail;
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        if (!keep) return;
        const kind = type.split(";")[0];
        const made = new File(chunks, `402-finish.${kind === "video/mp4" ? "mp4" : "webm"}`, { type: kind });
        if (!made.size) return setState("failed");
        setFile({ file: made, url: URL.createObjectURL(made) });
        setState("done");
      };
      recorder.start();

      let last = performance.now();
      let after = 0;
      const gears = replay.map((r) => r.state.gear);
      const loop = (now: number) => {
        const dt = Math.min(0.1, Math.max(0, now - last) / 1000);
        last = now;
        let cars = advance(t);
        t += dt * pace(cars[0].x, cars[1].x);
        cars = advance(t);
        replay.forEach((run, i) => {
          sounds[i]?.update({ rpm: cars[i].rpm, shiftLeft: run.finished ? 0 : run.state.shiftLeft }, !run.finished && t >= shot.offsets[i]);
          if (run.state.gear !== gears[i]) {
            gears[i] = run.state.gear;
            sounds[i]?.shift();
          }
        });
        // Далеко позаду суперника не чекаємо: час уже відомий
        const over = t > totals[0] && (replay[1].finished || t > totals[0] + 1);
        if (over) after += dt;
        paint(cars, over, now / 1000);
        if (after < AFTER) return void (raf = requestAnimationFrame(loop));
        keep = true;
        cleanup();
      };
      raf = requestAnimationFrame(loop);
    }

    document.addEventListener("visibilitychange", onHidden);
    film().catch(fail);
    return () => {
      keep = false;
      cleanup();
    };
  }, [shot, take, tr]);

  const canShare = file && typeof navigator.canShare === "function" && navigator.canShare({ files: [file.file] });

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="video-title" className="m-auto max-h-[96dvh] w-[min(94vw,26rem)] max-w-none rounded-2xl border border-line bg-bg p-4 text-ink">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="video-title" className="display text-2xl">{tr("Відео фінішу", "Finish video")}</h2>
        <button onClick={() => dialog.current?.close()} className="chip">{tr("Закрити", "Close")}</button>
      </div>
      {/* Висота обмежена, щоб кнопки лишалися на екрані */}
      <canvas ref={canvas} width={W} height={H} aria-hidden className={`mx-auto max-h-[66dvh] max-w-full rounded-xl ${file ? "hidden" : ""}`} />
      {file && <video src={file.url} controls autoPlay loop muted playsInline className="mx-auto max-h-[66dvh] max-w-full rounded-xl" />}
      <div className="mt-3 flex min-h-12 items-center justify-center gap-3" role="status">
        {state === "rec" && <p className="text-sm text-muted"><span aria-hidden className="text-red-500">●</span> {tr("Знімаю повтор, не закривай вікно", "Recording the replay, keep this open")}</p>}
        {state === "failed" && (
          <>
            <p className="text-sm text-muted">{tr("Відео не записалося.", "The video was not recorded.")}</p>
            <button onClick={() => { setState("rec"); setTake(take + 1); }} className="chip">{tr("Ще раз", "Try again")}</button>
          </>
        )}
        {file && (
          <>
            {canShare && <button onClick={() => void navigator.share({ files: [file.file], text: tr("Мій фініш на 402 м: https://drag-402.vercel.app", "My 402 m finish: https://drag-402.vercel.app") }).catch(() => {})} className="cta flex-1 py-3 text-lg">{tr("Поділитися", "Share")}</button>}
            <a href={file.url} download={file.file.name} className={canShare ? "chip" : "cta flex-1 py-3 text-center text-lg"}>{tr("Завантажити", "Download")}</a>
          </>
        )}
      </div>
    </dialog>
  );
}
