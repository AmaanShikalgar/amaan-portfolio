// Runs inline in <head>, before the first paint, and decides which opening plays.
//
// Default: the scroll opening (../hero/scroll-hero.tsx). ?hero=off skips it.
// ?intro=cover or ?intro=painting plays one of the older timed openings instead; ?intro=off skips everything.
// Nothing plays over a link to a section (#work, #contact...), or for anyone who prefers reduced motion.

export const introBootScript = `(function(){try{
if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
var q=new URLSearchParams(location.search);
var v=q.get("intro");
if(v==="cover"||v==="painting"){document.documentElement.setAttribute("data-intro",v);return;}
if(v==="off"||q.get("hero")==="off"||location.hash)return;
document.documentElement.setAttribute("data-hero","on");
}catch(e){}})();`;
