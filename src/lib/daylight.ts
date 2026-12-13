// The page's light follows the time of day in India: dawn, day, golden hour, dusk and night.
// globals.css tints the paper for each phase, and components/daylight.tsx adds the light itself
// (and at night, a lamp that follows the cursor). ?hour=22 previews any hour.

export type Phase = "dawn" | "day" | "golden" | "dusk" | "night";

// India is UTC+5:30 all year, with no daylight saving.
export function indiaHour(now = Date.now()) {
  return (now / 3_600_000 + 5.5) % 24;
}

export function phaseAt(h: number): Phase {
  if (h >= 5 && h < 8) return "dawn";
  if (h >= 8 && h < 16) return "day";
  if (h >= 16 && h < 18.5) return "golden";
  if (h >= 18.5 && h < 20.5) return "dusk";
  return "night";
}

// The ?hour= override, if the URL has a valid one.
export function hourOverride(search: string) {
  const v = new URLSearchParams(search).get("hour");
  const h = v === null || v.trim() === "" ? NaN : Number(v);
  return h >= 0 && h < 24 ? h : null;
}

// Runs inline in <head> so the paper is the right colour on the very first paint.
// Same rules as hourOverride and phaseAt above: keep them in step.
export const daylightBootScript = `(function(){try{
var v=new URLSearchParams(location.search).get("hour"),h=v===null||v.trim()===""?NaN:Number(v);
if(!(h>=0&&h<24))h=(Date.now()/36e5+5.5)%24;
var p=h>=5&&h<8?"dawn":h>=8&&h<16?"day":h>=16&&h<18.5?"golden":h>=18.5&&h<20.5?"dusk":"night";
document.documentElement.setAttribute("data-phase",p);
}catch(e){}})();`;
