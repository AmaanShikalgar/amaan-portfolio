// Runs inline in <head>, before the first paint, and decides whether an opening plays.
//
// While comparing the two openings, they only play when asked for: ?intro=cover or ?intro=painting.
// To make one the default, set DEFAULT_INTRO; it then plays once per browser session.
// Nobody who prefers reduced motion ever sees one.

export const DEFAULT_INTRO: "cover" | "painting" | null = null;

export const introBootScript = `(function(){try{
var v=new URLSearchParams(location.search).get("intro");
var d=${JSON.stringify(DEFAULT_INTRO)};
if(v!=="cover"&&v!=="painting"){
  if(v==="off"||!d||sessionStorage.getItem("intro-seen"))return;
  v=d;
}
if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
document.documentElement.setAttribute("data-intro",v);
}catch(e){}})();`;
