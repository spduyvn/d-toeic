"use client";

import { MAP_IDS, MAPS, RACER_IDS, RACERS } from "@/lib/games/racers";
import { useSettings } from "../../settings-provider";
import { Hero } from "../arcade/hero";
import { SCENES } from "./map-art";
import { RacerArt } from "./racer-art";

const PICK = "block h-full cursor-pointer rounded-xl border-2 border-edge bg-surface text-center transition-colors hover:border-brand-500 peer-checked:border-brand-600 peer-checked:bg-brand-50 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-500 dark:peer-checked:border-brand-500 dark:peer-checked:bg-brand-900/50";

/** Chọn nhân vật và (khi có xe) đường đua; lựa chọn được nhớ cho lần sau. */
export function RaceSetup({ onFoot = false }: { onFoot?: boolean }) {
  const { settings, update } = useSettings();
  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-2 font-semibold">{onFoot ? "Chọn nhân vật" : "Chọn tay đua"}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {RACER_IDS.map((id) => (
            <label key={id} className="relative">
              <input type="radio" name="racer" className="peer sr-only" checked={settings.racer === id} onChange={() => void update({ racer: id })} />
              <span className={`${PICK} p-2`}>
                {onFoot ? <span className="mx-auto block w-24 rounded-xl bg-sky-200 dark:bg-sky-900"><Hero id={id} pose="idle" className="mx-auto h-24" /></span> : <RacerArt id={id} className="mx-auto h-20" />}
                <span className="block text-sm font-semibold">{RACERS[id].name}</span>
                {!onFoot && <span className="block text-xs text-muted">{RACERS[id].blurb}</span>}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {!onFoot && <fieldset>
        <legend className="mb-2 font-semibold">Chọn đường đua</legend>
        <div className="grid grid-cols-3 gap-2">
          {MAP_IDS.map((id) => (
            <label key={id} className="relative">
              <input type="radio" name="map" className="peer sr-only" checked={settings.raceMap === id} onChange={() => void update({ raceMap: id })} />
              <span className={`${PICK} overflow-hidden`}>
                <svg viewBox="0 0 200 130" preserveAspectRatio="xMidYMax slice" className="h-14 w-full" style={{ background: SCENES[id].sky }} aria-hidden>{SCENES[id].back}{SCENES[id].far}{SCENES[id].near}</svg>
                <span className="block px-1 py-1.5 text-xs font-semibold">{MAPS[id]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>}
    </div>
  );
}
