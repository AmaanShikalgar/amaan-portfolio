// Runs inline in <head>, before the first paint, and decides which opening plays.
//
// Default: the scroll opening (../hero/scroll-hero.tsx). ?hero=off skips it.
// ?intro=cover or ?intro=painting plays one of the older timed openings instead; ?intro=off skips everything.
// Only the main page has an opening. Nothing plays over a link to a section (#work, #contact...), or for anyone who prefers reduced motion.
//
// When the scroll opening plays, this also starts downloading its painting (three pieces) straight away (rather than
// after the JS chunks), at the width it will actually be drawn: see heroImageWidth in ../hero/stage.ts.

// Kept in step with heroImageWidth in ../hero/stage.ts, which uses the same rule as a fallback.
// It also places the poster (the still painting shown until WebGL draws, .hero-poster in globals.css) exactly
// where pose(0) in stage.ts puts the three pieces, as fractions of the screen.
const pickImages = `var w=innerWidth,h=innerHeight,c=Math.max(w/1536,h/1024);
var need=1536*c*1.2*Math.min(devicePixelRatio||1,2),W=need<=1800?1536:need<=2600||w<700?2304:3072;
window.__heroWidth=W;
var tall=w/h<0.9,a=0.055*w,S=document.documentElement.style,left=3;
var P=function(n,x,y,s,X,Y,bw,bh){
var u="/hero/morning-"+n+"-"+(n=="sky"?Math.min(W,2304):W)+".webp",V=function(k,v){S.setProperty("--"+n+"-"+k,v)};
V("img","url("+u+")");V("x",(x+X*s)/w*100+"%");V("y",(y+Y*s)/h*100+"%");V("w",bw*s/w*100+"%");V("h",bh*s/h*100+"%");
var l=document.createElement("link");l.rel="preload";l.as="image";l.href=u;l.setAttribute("fetchpriority","high");
l.onload=function(){if(!--left)document.documentElement.setAttribute("data-hero-sharp","")};
document.head.appendChild(l)};
P("sky",(tall?0.5:0.51)*w,(tall?0.47:0.43)*h,c*(tall?1.12:1.06),-783,-420,1536,1024);
var s=tall?h/1480:c*1.03;
P("robot",tall?0.23*w:0.51*w+11+a,tall?0.35*h:0.43*h-4-a*0.16,s,0,-408,743,892);
P("man",tall?0.77*w:0.51*w-11-a,tall?0.62*h:0.43*h+4+a*0.12,s,-767,-153,887,747);`;

export const introBootScript = `(function(){try{
if(location.pathname!=="/")return;
if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
var q=new URLSearchParams(location.search);
var v=q.get("intro");
if(v==="cover"||v==="painting"){document.documentElement.setAttribute("data-intro",v);return;}
if(v==="off"||q.get("hero")==="off"||location.hash)return;
document.documentElement.setAttribute("data-hero","on");
["wheel","touchmove"].forEach(function(t){addEventListener(t,function(){window.__scrolled=true},{once:true,passive:true})});
${pickImages}
}catch(e){}})();`;
