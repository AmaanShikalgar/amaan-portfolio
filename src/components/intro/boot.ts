// Runs inline in <head>, before the first paint, and decides whether an opening plays.
//
// The painting plays once per browser session. ?intro=cover or ?intro=painting forces one; ?intro=off skips it.
// DEFAULT_INTRO picks which one plays by default (null for none).
// ?hero=painting or ?hero=robot shows the scroll opening instead (../hero/scroll-hero.tsx).
// It never plays over a link to a section (#work, #contact...), or for anyone who prefers reduced motion.

export const DEFAULT_INTRO: "cover" | "painting" | null = "painting";

export const introBootScript = `(function(){try{
var q=new URLSearchParams(location.search);
var hero=q.get("hero");
if((hero==="painting"||hero==="robot")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
  document.documentElement.setAttribute("data-hero",hero);
  return;
}
var v=q.get("intro");
var d=${JSON.stringify(DEFAULT_INTRO)};
if(v!=="cover"&&v!=="painting"){
  if(v==="off"||!d||location.hash||sessionStorage.getItem("intro-seen"))return;
  v=d;
}
if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
document.documentElement.setAttribute("data-intro",v);
}catch(e){}})();`;
