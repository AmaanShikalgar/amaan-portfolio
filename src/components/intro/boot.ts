// Runs inline in <head>, before the first paint, and decides which opening plays.
//
// Default: the scroll opening (../hero/scroll-hero.tsx). ?hero=off skips it.
// ?intro=cover or ?intro=painting plays one of the older timed openings instead; ?intro=off skips everything.
// Only the main page has an opening. Nothing plays over a link to a section (#work, #contact...), or for anyone who prefers reduced motion.
//
// When the scroll opening plays, this also starts downloading its painting straight away (rather than
// after the JS chunks), at the width it will actually be drawn: see heroImageUrl in ../hero/stage.ts.

// Kept in step with heroImageUrl in ../hero/stage.ts, which uses the same rule as a fallback.
// It also places the poster (the still painting shown until WebGL draws, .hero-poster in globals.css) exactly
// where layoutPlane and pose(0) in stage.ts put it, as fractions of the screen.
const pickImage = `var w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,2);
var need=(w/h<0.9?1.8*w:Math.max(w,2.21*h))*d;
var u="/hero/creation-machines-"+(need<=1800?1600:need<=2600?2400:3200)+".webp";
window.__heroImg=u;
var tall=w/h<0.9,W=tall?1.8*w:Math.max(2.2068*h,1.02*w),H=W/2.2068,lx=Math.max(0,(W-w)/2),ly=Math.max(0,(H-h)/2);
var x=tall?0.15*W:Math.min(lx,0.06*W),y=tall?0.03*h:Math.min(ly,Math.max(-ly,0.02*h-0.054*H));
var S=document.documentElement.style,P=function(k,v){S.setProperty("--poster-"+k,v)};
P("img","url("+u+")");P("w",W/w*100+"%");P("h",H/h*100+"%");P("x",(w/2+x-W/2)/w*100+"%");P("y",(h/2-y-H/2)/h*100+"%");
P("apart",(tall?0.1:0.13)*w/W*100+"%");
if(tall)document.documentElement.setAttribute("data-hero-tall","");
var l=document.createElement("link");l.rel="preload";l.as="image";l.href=u;l.setAttribute("fetchpriority","high");
l.onload=function(){document.documentElement.setAttribute("data-hero-sharp","")};
document.head.appendChild(l);`;

export const introBootScript = `(function(){try{
if(location.pathname!=="/")return;
if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
var q=new URLSearchParams(location.search);
var v=q.get("intro");
if(v==="cover"||v==="painting"){document.documentElement.setAttribute("data-intro",v);return;}
if(v==="off"||q.get("hero")==="off"||location.hash)return;
document.documentElement.setAttribute("data-hero","on");
["wheel","touchmove"].forEach(function(t){addEventListener(t,function(){window.__scrolled=true},{once:true,passive:true})});
${pickImage}
}catch(e){}})();`;
