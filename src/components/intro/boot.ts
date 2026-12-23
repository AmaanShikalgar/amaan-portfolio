// Runs inline in <head>, before the first paint, and decides which opening plays.
//
// Default: the scroll opening (../hero/scroll-hero.tsx). ?hero=off skips it.
// ?intro=cover or ?intro=painting plays one of the older timed openings instead; ?intro=off skips everything.
// Nothing plays over a link to a section (#work, #contact...), or for anyone who prefers reduced motion.
//
// When the scroll opening plays, this also starts downloading its painting straight away (rather than
// after the JS chunks), at the width it will actually be drawn: see heroImageUrl in ../hero/stage.ts.

// Kept in step with heroImageUrl in ../hero/stage.ts, which uses the same rule as a fallback.
const pickImage = `var w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,2);
var need=(w/h<0.9?1.8*w:Math.max(w,2.21*h))*d;
var u="/hero/creation-machines-"+(need<=1800?1600:need<=2600?2400:3200)+".webp";
window.__heroImg=u;
var l=document.createElement("link");l.rel="preload";l.as="image";l.href=u;l.setAttribute("fetchpriority","high");
document.head.appendChild(l);`;

export const introBootScript = `(function(){try{
if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
var q=new URLSearchParams(location.search);
var v=q.get("intro");
if(v==="cover"||v==="painting"){document.documentElement.setAttribute("data-intro",v);return;}
if(v==="off"||q.get("hero")==="off"||location.hash)return;
document.documentElement.setAttribute("data-hero","on");
["wheel","touchmove"].forEach(function(t){addEventListener(t,function(){window.__scrolled=true},{once:true,passive:true})});
${pickImage}
}catch(e){}})();`;
