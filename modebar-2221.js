/* ZAP + EVOLVE · mode bar drawing module (body track, 2026-11-30). Used by the icon page's previews and by scripts/icon_research.py for the stills,
   so the stills and the preview are the same drawing. All shapes are drawn by Claude from coordinates (AI-made); the bolt picture is the real panel's own.
   Units are panel pixels at 1x (panel 754 wide). D = icon/options/live.json. img = {bg, off, full} (the empty bar strip at 2x, the bolt outline, the bolt filled).
   State: st = {L, T, Z: knob values 0..10, dir: {L, T, Z: direction name or 'none'}, m: {t: seconds of sound so far, ph: wave shift 0..1, a: 0..1 how much sound motion, loud: -1..1 smoothed},
                col: optional {mode: 'now' | 'deep' | 'accent' | 'stage' | 'value' | 'none', stage: 1..3}}.
   Colour rules (col.mode): 'now' = each picture as first drawn (the bolt, the M bird, the wedge and the fan carry the bolt's orange; the rest is ink) · 'deep' = as 'now' with a deeper orange (asked for in meeting round 3: the bolt's orange is almost as light as the body) · 'accent' = one accent, the bolt's orange, in every cell ·
   'stage' = the colour of the stage that is on · 'value' = the fill gets warmer with the cell's own knob · 'none' = ink only. Fills are flat, no glow.
   Shape follows the knob; motion (m) happens only while sound passes. Nothing flashes: every loop is 1.3 s or longer and smoothed.
   'heat' = every cell takes a colour that comes in and deepens with its own knob, orange at the bottom to red at 10 (rule HG; the default since the owner said that nothing may stay black at the top).
   st.stage (1..3, or col.stage): the stage that is on, used by the per-stage EQ curve.
   The owner's pick for the version with the mode bar: first {L: 'bolt', T: 'sharp', Z: 'steps'} (2026-11-30, PICK_BEFORE); then cells 1 and 3 swapped: needle = LEVEL, bolt = ZAP (PICK, with colour rule 'heat');
   then TONE = the per-stage EQ curve, chosen by the owner on 2026-11-30 (relayed: "그럼 그걸로 하자"): PICK = {L: 'needle', T: 'eqstage', Z: 'boltbeat'}. 'sharp' and 'eqtilt' stay as candidates. */
(function(root){
  function fr(v){ return ((v%1)+1)%1; }
  function clamp(v,a,b){ return v<a?a:v>b?b:v; }
  function num(p,q){ return p-q; }
  var TAU=Math.PI*2, K=2;

  root.ModeBar=function(D,img){
    var S=D.strip, INK=D.inkA, SOLID=D.ink, FILL=D.fill, DEEP='rgb(222,130,24)', ss=1, tcache={}, HEAT=false, STAGE=1;
    var STG={1:'rgb(52,104,214)',2:'rgb(132,62,214)',3:'rgb(64,190,186)'};      /* the stage colours, a little lower than on the coins, as flat print colours */
    var CEN={L:[146,388], T:[(D.pulse[0]+D.pulse[2])/2,(D.pulse[1]+D.pulse[3])/2], Z:[D.cen[0],D.cen[1]]};
    var HW=(D.pulse[2]-D.pulse[0])/2, TOP=(D.pulse[3]-D.pulse[1])/2-5;
    function mix(a,b,t){ return [0,1,2].map(function(i){ return Math.round(a[i]+(b[i]-a[i])*t); }); }
    function ramp(v){ if(v<0.5) return null; var t=clamp(v/10,0,1), p=t<0.5?mix([250,205,90],[238,165,43],t/0.5):mix([238,165,43],[210,70,36],(t-0.5)/0.5); return 'rgb('+p.join(',')+')'; }
    function heat(v){ if(v<0.5) return null; return 'rgb('+mix([226,138,28],[206,58,30],clamp(v/10,0,1)).join(',')+')'; }      /* always deeper than the body (232,178,79): 1.4 to 1 at the bottom, 2.6 to 1 at 10 */
    function colourFor(st,k,own){ var c=st.col||{}; switch(c.mode){ case 'heat': return heat(st[k]); case 'deep': return own?DEEP:null; case 'accent': return FILL; case 'stage': return STG[c.stage||1]||FILL; case 'value': return ramp(st[k]); case 'none': return null; default: return own?FILL:null; } }
    function shadow(cx,on){ cx.shadowColor=on?'rgba(0,0,0,0.10)':'rgba(0,0,0,0)'; cx.shadowOffsetX=on?ss:0; cx.shadowOffsetY=on?1.5*ss:0; cx.shadowBlur=on?4*ss:0; }
    function pen(cx,w,join,limit){ cx.lineWidth=w; cx.strokeStyle=INK; cx.lineJoin=join||'miter'; cx.miterLimit=limit||4; cx.lineCap='butt'; }
    function poly(cx,pts,close){ cx.beginPath(); pts.forEach(function(p,i){ if(i) cx.lineTo(p[0],p[1]); else cx.moveTo(p[0],p[1]); }); if(close) cx.closePath(); }
    /* a line in the bolt's style: ink outside, a thin core of colour inside. amt 0..1 = how much of the core is there (it comes in with the knob) */
    function tube(cx,w,join,limit,col,amt){ pen(cx,w,join,limit); cx.stroke(); if(col&&amt>0.02){ cx.lineWidth=w*(HEAT?0.62:0.42)*amt; cx.strokeStyle=col; cx.lineJoin='round'; cx.stroke(); } }

    /* ---- waves. u = place inside one wave (0..1); n = how many waves fit in the cell; the wave is always laid out about the middle of the cell */
    function crush(d,u){ var g=1+14*d*d, amp=0.62+0.38*Math.min(1,d/0.5), over=Math.max(0,d-0.5)*2, bias=0.30*over, dent=0.50*over;
      var v=Math.tanh(g*(Math.sin(TAU*u)+bias))/Math.tanh(g*(1+bias));
      if(v>0.6) v-=dent*Math.max(0,1-Math.abs(u-0.30)/0.07); else if(v<-0.6) v+=0.7*dent*Math.max(0,1-Math.abs(u-0.74)/0.07);
      return v*amp; }
    function ampFor(c){ var h=4, a=0.84; for(var i=0;i<8;i++) a=(TOP+h-h*Math.sqrt(1+c*c*a*a))/TOP; return a; }      /* a pointed peak sticks out further (its mitre), so the line is drawn lower: same outer height at every value */
    function sharpV(a,e,u){ var v=(1-a)*Math.sin(TAU*u)+a*(4*Math.abs(fr(u-0.25)-0.5)-1); return (v<0?-1:1)*Math.pow(Math.abs(v),e); }
    var BRK=[0.23,0.25,0.30,0.37,0.67,0.74,0.75,0.81];
    function wave(cx,c,f,ph,w,join,limit,col,amt,n){ var N=200, xs=[], i; n=n||1; for(i=0;i<=N;i++) xs.push(i/N);
      BRK.forEach(function(q){ for(var k=-4;k<=4;k++){ var x=0.5+(q-0.5+ph+k)/n; if(x>0&&x<1) xs.push(x); } }); xs.sort(num); cx.beginPath();
      xs.forEach(function(x,j){ var X=c[0]-HW+x*2*HW, Y=c[1]-f(fr(n*(x-0.5)+0.5-ph)); if(j) cx.lineTo(X,Y); else cx.moveTo(X,Y); });
      tube(cx,w,join,limit,col,amt); }
    function core(v){ return clamp(v/(HEAT?10:5),0,1); }      /* rule 'heat': the core keeps growing up to 10 and gets wider, so the line shows colour, not ink, at the top */
    function drawCrush(cx,v,m,c,col){ var d=v/10; wave(cx,c,function(u){ return crush(d,u)*TOP; },m.ph,8,'miter',3,col,core(v)); }
    function drawCrushC(cx,v,m,c,col){ var d=v/10; wave(cx,c,function(u){ return crush(d,u)*TOP; },m.ph+0.25,8,'miter',3,col,core(v)); }      /* the same wave started a quarter later: its peak sits in the middle of the cell */
    function drawSharp(cx,v,m,c,col){ var d=v/10, a=Math.min(1,d/0.5), e=1+1.6*Math.max(0,d-0.4)/0.6, amp=ampFor(4*a*e*TOP/(2*HW));
      wave(cx,c,function(u){ return sharpV(a,e,u)*amp*TOP; },m.ph,8,'miter',6,col,core(v)); }
    function drawRipple(cx,v,m,c,col){ var r=Math.pow(v/10,1.1)*11; wave(cx,c,function(u){ return (40-r)*Math.sin(TAU*u)+r*Math.sin(TAU*5*u); },m.ph,6,'round',4,col,core(v)); }
    function drawCycles(cx,v,m,c,col){ wave(cx,c,function(u){ return Math.sin(TAU*u)*TOP; },m.ph,8,'round',4,col,core(v),1+2*v/10); }                  /* 1 round wave -> 3 round waves */
    function drawCyclesThin(cx,v,m,c,col){ var d=v/10; wave(cx,c,function(u){ return Math.sin(TAU*u)*(TOP+d); },m.ph,8-2*d,'round',4,col,core(v),1+2*d); }    /* the same, the line thins from 8 to 6 so three waves stay apart (meeting round 3) */
    function drawCycSoft(cx,v,m,c,col){ var d=v/10, n=1+d, a=Math.min(1,d/0.5), e=1+0.8*Math.max(0,d-0.4)/0.6;
      wave(cx,c,function(u){ return sharpV(a,e,u)*TOP; },m.ph,8,'round',4,col,core(v),n); }                                                         /* 1 broad round wave -> 2 narrow waves whose tips stay a little round (meeting round 3) */
    function drawCycSharp(cx,v,m,c,col){ var d=v/10, n=1+d, a=Math.min(1,d/0.5), e=1+0.8*Math.max(0,d-0.4)/0.6, amp=ampFor(4*a*e*TOP/(2*HW)*n);
      wave(cx,c,function(u){ return sharpV(a,e,u)*amp*TOP; },m.ph,8,'miter',6,col,core(v),n); }                                                     /* 1 broad round wave -> 2 narrow pointed waves */
    function drawHarm(cx,v,m,c,col){ var Nf=1+9*v/10, mx=0, i, k;                                                                                    /* a sine that gains overtones until it is a sawtooth */
      function s(u){ var y=0; for(k=1;k<=10;k++){ var w=clamp(Nf-k+1,0,1); if(w<=0) break; y+=w*(k%2?1:-1)*Math.sin(TAU*k*u)/k; } return y; }
      for(i=0;i<200;i++) mx=Math.max(mx,Math.abs(s(i/200)));
      wave(cx,c,function(u){ return s(u)/mx*TOP*0.98; },m.ph,7,'round',4,col,core(v)); }
    function drawFilter(cx,v,m,c,col){ var xc=-34+v/10*68, i, n=60;                                                                                  /* not a waveform: the curve of a filter that lets more highs through */
      function y(x){ return -30+62/(1+Math.exp(-(x-xc)/9)); }
      cx.translate(c[0],c[1]);
      if(col){ cx.beginPath(); cx.moveTo(-52,36); for(i=0;i<=n;i++){ var x=-52+104*i/n; cx.lineTo(x,y(x)); } cx.lineTo(52,36); cx.closePath(); cx.fillStyle=col; cx.fill(); }
      cx.beginPath(); cx.moveTo(-52,36); cx.lineTo(52,36); pen(cx,3); cx.stroke();
      cx.beginPath(); for(i=0;i<=n;i++){ var x2=-52+104*i/n; if(i) cx.lineTo(x2,y(x2)); else cx.moveTo(x2,y(x2)); } pen(cx,8,'round'); cx.stroke(); }

    /* ---- TONE as an EQ curve (the owner, 2026-11-30: base the TONE picture on what the EQ really does). Across = frequency, 60 Hz to 12 kHz on a log scale; up = level.
       The numbers are the parts of the plugin's Source/dsp/Stages.h that TONE moves (read on 2026-11-30); each stage's fixed voicing is left out. A drawing from those numbers, not a measurement.
       all stages: the shelf above 1.5 kHz, -3 dB at TONE 0 to +2 dB at 10 · stage 1: top end 5.5 to 9.5 kHz, 3 kHz 0 to +3 dB · stage 2: 600 Hz +3 dB hump to 980 Hz -9 dB scoop, top end 5.2 to 7 kHz
       stage 3: low bump 160 Hz +2.5 dB to 85 Hz +3.5 dB, notch 550 Hz -5 dB to 750 Hz -10 dB, 1.1 kHz 0 to -5 dB, 2 kHz +2.5 to 0 dB, shelf above 5 kHz +1 to +3 dB, top end 7 to 8 kHz */
    var LG=Math.log(10), U0=Math.log(60)/LG, DEC=Math.log(12000/60)/LG;
    function lg(f){ return Math.log(f)/LG; }
    function ex(a,b,t){ return a*Math.pow(b/a,t); }
    function shelfDb(u,fc,g){ return g/(1+Math.exp(-(u-lg(fc))/0.11)); }
    function bellDb(u,fc,g,w){ var d=(u-lg(fc))/w; return g*Math.exp(-d*d); }
    function lpDb(u,fc,n){ return -10*Math.log(1+Math.pow(Math.pow(10,u)/fc,2*n))/LG; }
    function eqDb(stage,t,u){ var y=shelfDb(u,1500,-3+5*t);
      if(stage===1) y+=bellDb(u,3000,3*t,0.17)+lpDb(u,ex(5500,9500,t),2);
      else if(stage===2) y+=bellDb(u,ex(600,980,t),3-12*t,0.20)+lpDb(u,ex(5200,7000,t),4);
      else if(stage===3) y+=bellDb(u,ex(160,85,t),2.5+t,0.20)+bellDb(u,ex(550,750,t),-5-5*t,0.16)+bellDb(u,1100,-5*t,0.15)+bellDb(u,2000,2.5-2.5*t,0.17)+shelfDb(u,5000,1+2*t)+lpDb(u,ex(7000,8000,t),2);
      return y; }
    function eqDraw(cx,v,m,c,col,stage,S,y0){ var t=v/10, n=72, i, pts=[], base=42;
      cx.translate(c[0],c[1]);
      for(i=0;i<=n;i++){ var x=-50+100*i/n, y=Math.max(-44,y0-S*eqDb(stage,t,U0+DEC*i/n)); if(y>base-4){ pts.push([x,base-4]); if(i>n/2) break; } else pts.push([x,y]); }      /* the curve ends where the top end falls to the floor */
      if(col){ cx.beginPath(); cx.moveTo(-50,base); pts.forEach(function(p){ cx.lineTo(p[0],p[1]); }); cx.lineTo(pts[pts.length-1][0],base); cx.closePath(); cx.fillStyle=col; cx.fill(); }      /* the area under the curve takes the colour */
      cx.beginPath(); cx.moveTo(-52,base); cx.lineTo(52,base); pen(cx,3); cx.stroke();
      poly(cx,pts); pen(cx,7,'round'); cx.lineCap='round'; cx.stroke(); cx.lineCap='butt';
      if(m.a>0.03){ var p=pts[Math.min(pts.length-1,Math.floor(fr(m.t/2)*pts.length))]; cx.beginPath(); cx.arc(p[0],p[1],6*m.a,0,TAU); cx.fillStyle=col||FILL; cx.fill(); pen(cx,2.5); cx.stroke(); } }      /* with sound: a dot runs along the curve, once per 2 s */
    function drawEqTilt(cx,v,m,c,col){ eqDraw(cx,v,m,c,col,0,7,6); }             /* only what every stage shares: the highs go down and up */
    function drawEqStage(cx,v,m,c,col){ eqDraw(cx,v,m,c,col,STAGE,3.2,0); }     /* with the middle of the stage that is on */

    /* ---- LEVEL */
    function tint(col){ if(col===FILL) return img.full; if(tcache[col]) return tcache[col];
      var cv=document.createElement('canvas'), x; cv.width=img.full.naturalWidth||img.full.width; cv.height=img.full.naturalHeight||img.full.height; x=cv.getContext('2d');
      x.drawImage(img.full,0,0); x.globalCompositeOperation='source-atop'; x.fillStyle=col; x.fillRect(0,0,cv.width,cv.height); x.globalCompositeOperation='source-over'; x.drawImage(img.off,0,0);
      tcache[col]=cv; return cv; }
    /* heartbeat (asked for by the owner, 2026-11-30: the full bolt did not move): two bumps, the second smaller, then rest. One beat per 1.6 s, on the same clock as the bird's bristle;
       a quick rise (0.06 s) and an eased fall (0.34 s). Stronger with LEVEL (none at 0) and with loudness; only while sound passes (m.a). A change of size, not of light: nothing flashes */
    function bump(t){ return t<0||t>0.4?0:t<0.06?t/0.06:Math.pow(1-(t-0.06)/0.34,2); }
    function heart(m){ var pk=m.t%1.6; return Math.max(bump(pk),0.6*bump(pk-0.30)); }
    function drawBolt(cx,v,m,c,col){ boltAt(cx,v,m,c,col,0); }
    function drawBoltBeat(cx,v,m,c,col){ boltAt(cx,v,m,c,col,0.06); }      /* at most 6% larger, like the bird's bristle */
    function drawBoltBeat2(cx,v,m,c,col){ boltAt(cx,v,m,c,col,0.10); }     /* at most 10% larger */
    function boltAt(cx,v,m,c,col,k){ cx.translate(c[0]-CEN.L[0],c[1]-CEN.L[1]); var B=D.bolt,      /* c: the middle of the cell it is drawn in (the bolt can sit in the ZAP cell) */
       lv=v<=0.01?0:clamp(v/10+m.loud*0.025,0.02,1), y=(B.bottom-lv*(B.bottom-B.top))/K;
      var s=1+k*clamp(v/10,0,1)*clamp(0.75+0.35*m.loud,0.4,1.1)*m.a*heart(m), mx=(B.x+B.w/2)/K, my=(B.y+B.h/2)/K;
      if(s!==1){ cx.translate(mx,my); cx.scale(s,s); cx.translate(-mx,-my); }
      shadow(cx,true); cx.drawImage(img.off,B.x/K,B.y/K,B.w/K,B.h/K); shadow(cx,false);
      if(lv>0){ cx.save(); cx.beginPath(); cx.rect(B.x/K,y,B.w/K,(B.y+B.h)/K-y); cx.clip(); cx.drawImage(tint(col||SOLID),B.x/K,B.y/K,B.w/K,B.h/K); cx.restore(); } }
    function drawBars(cx,v,m,c,col){ var n=5, w=14, g=6, base=42, top=Math.min(n-1,Math.floor(Math.max(0,v/2-0.001)));
      cx.translate(c[0],c[1]);
      for(var i=0;i<n;i++){ var x=-(n*w+(n-1)*g)/2+i*(w+g), h=20+i*16, f=clamp(v/2-i,0,1);
        if(i===top&&f>0) f=clamp(f+0.07*m.loud,0.05,1);
        if(f>0){ cx.fillStyle=col||SOLID; cx.fillRect(x,base-h*f,w,h*f); }
        pen(cx,3); cx.strokeRect(x+1.5,base-h+1.5,w-3,h-3); } }
    function drawWedge(cx,v,m,c,col){ var T=[[-50,36],[50,36],[50,-36]], q=v<=0.01?0:clamp(v/10+m.loud*0.025,0,1);
      cx.translate(c[0],c[1]);
      if(q>0){ cx.save(); cx.beginPath(); cx.rect(-52,-40,2+q*100,80); cx.clip(); poly(cx,T,true); shadow(cx,true); cx.fillStyle=col||SOLID; cx.fill(); shadow(cx,false); cx.restore(); }
      poly(cx,T,true); pen(cx,4,'miter',8); cx.stroke(); }

    /* ---- TONE, not waves */
    function drawBeam(cx,v,m,c,col){ var a=(v-5)/5*24+2.2*Math.sin(TAU*m.t/2.6)*m.a;
      cx.translate(c[0],c[1]);
      poly(cx,[[0,7],[-14,38],[14,38]],true); cx.fillStyle=SOLID; cx.fill();
      cx.beginPath(); cx.moveTo(-48,a); cx.lineTo(48,-a); pen(cx,8); cx.stroke();
      [[-48,a,11],[48,-a,6.5]].forEach(function(p){ cx.beginPath(); cx.arc(p[0],p[1],p[2],0,TAU); cx.fillStyle=col||SOLID; cx.fill(); if(col){ pen(cx,2.5); cx.stroke(); } }); }
    function drawSpectrum(cx,v,m,c,col){ var n=6, w=11, g=6, base=44, tilt=(v-5)/5;
      cx.translate(c[0],c[1]);
      for(var i=0;i<n;i++){ var x=-(n*w+(n-1)*g)/2+i*(w+g), h=44+tilt*(i-2.5)/2.5*36+5*Math.sin(TAU*m.t/(1.7+0.23*i)+i*1.3)*m.a; h=clamp(h,6,86);
        cx.fillStyle=col||SOLID; cx.fillRect(x,base-h,w,h); if(col){ pen(cx,2); cx.strokeRect(x+1,base-h+1,w-2,h-2); } } }
    function drawSun(cx,v,m,c,col){ var q=v/10; cx.translate(c[0],c[1]); cx.beginPath(); cx.arc(0,0,15,0,TAU); cx.fillStyle=col||SOLID; cx.fill(); if(col){ pen(cx,3); cx.stroke(); } pen(cx,7);
      for(var i=0;i<8;i++){ var len=q*26*(i%2?0.7:1); if(len<1.5) continue; len+=2.2*Math.sin(TAU*m.t/2.4+i*Math.PI)*m.a;
        var a=i*Math.PI/4, r0=23, r1=r0+len; cx.beginPath(); cx.moveTo(Math.cos(a)*r0,Math.sin(a)*r0); cx.lineTo(Math.cos(a)*r1,Math.sin(a)*r1); cx.stroke(); } }

    /* ---- ZAP */
    function path(cx,pts,ox,oy,sc){ pts.forEach(function(p,i){ var X=ox+p[0]*sc, Y=oy+p[1]*sc; if(i) cx.lineTo(X,Y); else cx.moveTo(X,Y); }); cx.closePath(); }
    function box(pts){ var a=[1e9,1e9,-1e9,-1e9]; pts.forEach(function(p){ a[0]=Math.min(a[0],p[0]); a[1]=Math.min(a[1],p[1]); a[2]=Math.max(a[2],p[0]); a[3]=Math.max(a[3],p[1]); }); return a; }
    function ring(cx,pts,ox,oy,sc,w){ cx.save(); cx.beginPath(); path(cx,pts,ox,oy,sc); cx.clip(); cx.beginPath(); path(cx,pts,ox,oy,sc); cx.lineWidth=2*w; cx.lineJoin='miter'; cx.miterLimit=10; cx.strokeStyle=SOLID; cx.stroke(); cx.restore(); }
    function drawSweep(cx,v,m,c,col){ var t=v/10, A=D.anch, pts=D.frontA.slice(), sc=D.sc, b=0.03*(0.5-0.5*Math.cos(TAU*m.t/2.5))*m.a;
      D.tips0.forEach(function(p0,i){ var p1=D.tips10[i], x=p0[0]+(p1[0]-p0[0])*t, y=p0[1]+(p1[1]-p0[1])*t; if(i%2===0){ x=A[0]+(x-A[0])*(1+b); y=A[1]+(y-A[1])*(1+b); } pts.push([x,y]); });
      pts=pts.concat(D.frontB); var ox=c[0]-(D.ub[0]+D.ub[2])/2*sc, oy=c[1]-(D.ub[1]+D.ub[3])/2*sc;
      if(col){ cx.beginPath(); path(cx,pts,ox,oy,sc); shadow(cx,true); cx.fillStyle=col; cx.fill(); shadow(cx,false); ring(cx,pts,ox,oy,sc,2.6); cx.beginPath(); path(cx,D.eye,ox,oy,sc); cx.fillStyle=SOLID; cx.fill(); }
      else { cx.beginPath(); path(cx,pts,ox,oy,sc); path(cx,D.eye,ox,oy,sc); shadow(cx,true); cx.fillStyle=SOLID; cx.fill('evenodd'); shadow(cx,false); } }
    function drawSteps(cx,v,m,c,col){ var fierce=v>=7.5, base=fierce?D.head:D.headS, sc=fierce?0.92:0.86, w=v<2.5?4.7:2.6, bx=box(base), pk=m.t%1.6, r=(pk<0.4?0.06*(1-pk/0.4):0)*m.a;
      var ox=c[0]-(bx[0]+bx[2])/2*sc, oy=c[1]-(bx[1]+bx[3])/2*sc, pts=base.map(function(p){ return p[0]>80?[60+(p[0]-60)*(1+r),60+(p[1]-60)*(1+r)]:p; });
      if(v>=2.5&&col){ cx.beginPath(); path(cx,pts,ox,oy,sc); shadow(cx,true); cx.fillStyle=col; cx.fill(); shadow(cx,false); }
      ring(cx,pts,ox,oy,sc,w);
      cx.beginPath(); path(cx,D.eye,ox,oy,sc); cx.fillStyle=SOLID; cx.fill();
      if(v>=2.5){ cx.lineWidth=w*0.8; cx.lineCap='butt'; cx.strokeStyle=SOLID;
        [D.mouth].concat(fierce?D.strokes:[]).forEach(function(ln){ cx.beginPath(); cx.moveTo(ox+ln[0][0]*sc,oy+ln[0][1]*sc); cx.lineTo(ox+ln[1][0]*sc,oy+ln[1][1]*sc); cx.stroke(); }); } }
    function drawForks(cx,v,m,c,col){ var k=v/10*20+1.5*Math.sin(TAU*m.t/1.9)*m.a, P=[[12,-50],[-6-k*0.5,-16],[6+k*0.4,-4],[-10,50]];
      cx.translate(c[0],c[1]);
      function br(p,dx,dy,len,ph){ if(len<0.08) return; var L=len*(1+0.12*Math.sin(TAU*m.t/1.3+ph)*m.a);      /* a fork is one straight line heading down, away from the main bolt */
        poly(cx,[p,[p[0]+dx*L,p[1]+dy*L]]); tube(cx,5,'miter',4,col,core(v)); }
      br(P[2],18,34,clamp((v-2)/3,0,1),0); br(P[1],-14,34,clamp((v-5)/3,0,1),2); br([(P[2][0]+P[3][0])/2,(P[2][1]+P[3][1])/2],15,22,clamp((v-7.5)/2.5,0,1),4);
      poly(cx,P); tube(cx,8,'miter',5,col,core(v)); }
    function drawCurve(cx,v,m,c,col){ var g=1+(v/10)*(v/10)*9, R=38, n=60, i;
      cx.translate(c[0],c[1]); pen(cx,3); cx.strokeRect(-44,-44,88,88);
      function f(x){ return Math.tanh(g*x)/Math.tanh(g); }
      cx.beginPath(); for(i=0;i<=n;i++){ var x=-1+2*i/n; if(i) cx.lineTo(x*R,-f(x)*R); else cx.moveTo(x*R,-f(x)*R); } tube(cx,7,'round',4,col,core(v));
      if(m.a>0.03){ var xd=Math.sin(TAU*m.t/1.4); cx.beginPath(); cx.arc(xd*R,-f(xd)*R,6.5*m.a,0,TAU); cx.fillStyle=col||FILL; cx.fill(); pen(cx,2.5); cx.stroke(); } }
    function drawNeedle(cx,v,m,c,col){ var R=56, py=38, a0=-150*Math.PI/180, a1=-30*Math.PI/180, a=a0+(a1-a0)*clamp(v/10+m.loud*0.06,0,1), i;
      cx.translate(c[0],c[1]);
      cx.beginPath(); cx.arc(0,py,R,a0,a1); pen(cx,4); cx.stroke();
      if(col){ if(a>a0+0.02){ cx.beginPath(); cx.arc(0,py,R-9,a0,a); cx.lineWidth=13; cx.lineCap='butt'; cx.strokeStyle=col; cx.stroke(); } }      /* with a colour: the band the needle has passed fills up */
      else if(!HEAT){ cx.beginPath(); cx.arc(0,py,R-3,a0+(a1-a0)*0.74,a1); pen(cx,10); cx.stroke(); }      /* without a colour rule: the thick hot zone, as first drawn */
      for(i=0;i<=4;i++){ var t=a0+(a1-a0)*i/4; cx.beginPath(); cx.moveTo(Math.cos(t)*(R+2),py+Math.sin(t)*(R+2)); cx.lineTo(Math.cos(t)*(R+10),py+Math.sin(t)*(R+10)); pen(cx,3); cx.stroke(); }
      cx.beginPath(); cx.moveTo(0,py); cx.lineTo(Math.cos(a)*(R-8),py+Math.sin(a)*(R-8)); pen(cx,6); cx.stroke();
      cx.fillStyle=SOLID; cx.beginPath(); cx.arc(0,py,8,0,TAU); cx.fill(); }
    function drawEye(cx,v,m,c,col){ var R=42, w=clamp(300-v/10*288-Math.max(0,m.loud)*14,8,300)*Math.PI/180, d=Math.PI/2;
      cx.translate(c[0],c[1]);
      cx.beginPath(); cx.moveTo(0,0); cx.arc(0,0,R-2,d+w/2,d-w/2+TAU); cx.closePath(); shadow(cx,true); cx.fillStyle=col||SOLID; cx.fill(); shadow(cx,false);
      [d+w/2,d-w/2].forEach(function(t){ cx.beginPath(); cx.moveTo(0,0); cx.lineTo(Math.cos(t)*R,Math.sin(t)*R); pen(cx,3); cx.stroke(); });
      cx.beginPath(); cx.arc(0,0,R,0,TAU); pen(cx,5); cx.stroke();
      cx.fillStyle=SOLID; cx.beginPath(); cx.arc(0,0,9,0,TAU); cx.fill(); }

    /* own: the picture carries the bolt's orange when no colour rule is set */
    var DIRS={
      L:{ bolt:{ko:'번개가 차오름 (고르신 안)',en:'Bolt that fills (your pick)',draw:drawBolt,own:1}, boltbeat:{ko:'번개가 차오름 + 심장 박동',en:'Bolt that fills + heartbeat',draw:drawBoltBeat,own:1},
          boltbeat2:{ko:'번개가 차오름 + 심장 박동, 세게',en:'Bolt that fills + heartbeat, strong',draw:drawBoltBeat2,own:1}, bars:{ko:'계단 막대',en:'Rising bars',draw:drawBars}, needle:{ko:'바늘 계기판 (지금 기본)',en:'Needle gauge (default now)',draw:drawNeedle}, wedge:{ko:'차오르는 쐐기',en:'Wedge that fills',draw:drawWedge,own:1} },
      T:{ sharp:{ko:'날카로워지는 웨이브폼 (먼저 고르신 안)',en:'Sharper waveform (your first pick)',draw:drawSharp}, cycles:{ko:'물결이 촘촘해짐',en:'More waves',draw:drawCycles}, cyclesthin:{ko:'물결이 촘촘해짐, 선이 가늘어짐',en:'More waves, thinner line',draw:drawCyclesThin}, cycsharp:{ko:'촘촘해지고 뾰족해짐',en:'More and sharper waves',draw:drawCycSharp}, cycsoft:{ko:'촘촘해지고 뾰족해짐, 끝은 둥글게',en:'More and sharper waves, soft tips',draw:drawCycSoft},
          harm:{ko:'배음이 늘어 톱니가 됨',en:'Gains overtones',draw:drawHarm}, filter:{ko:'필터 곡선',en:'Filter curve',draw:drawFilter}, eqtilt:{ko:'EQ 곡선, 고음 쪽이 오르내림',en:'EQ curve, the highs go down and up',draw:drawEqTilt}, eqstage:{ko:'EQ 곡선, 단계별 (고르신 안)',en:'EQ curve, per stage (your pick)',draw:drawEqStage},
          crush:{ko:'찌그러지는 웨이브폼',en:'Crushed waveform',draw:drawCrush}, crushc:{ko:'찌그러지는 웨이브폼, 가운데 맞춤',en:'Crushed waveform, centred',draw:drawCrushC},
          beam:{ko:'기울어지는 저울',en:'Tilting beam',draw:drawBeam}, spectrum:{ko:'한쪽으로 기우는 막대',en:'Bars that lean',draw:drawSpectrum}, ripple:{ko:'잔물결이 생기는 물결',en:'Wave that gains ripples',draw:drawRipple}, sun:{ko:'밝기 표시',en:'Brightness sign',draw:drawSun} },
      Z:{ bolt:{ko:'번개가 차오름',en:'Bolt that fills',draw:drawBolt,own:1}, boltbeat:{ko:'번개가 차오름 + 심장 박동 (지금 기본)',en:'Bolt that fills + heartbeat (default now)',draw:drawBoltBeat,own:1},
          boltbeat2:{ko:'번개가 차오름 + 심장 박동, 세게',en:'Bolt that fills + heartbeat, strong',draw:drawBoltBeat2,own:1}, steps:{ko:'새, 선 면 깃털 (고르신 안)',en:'Bird, line fill feathers (your pick)',draw:drawSteps,own:1}, sweep:{ko:'새, 깃털이 뒤로 뻗음',en:'Bird, feathers sweep back',draw:drawSweep},
          crush:{ko:'찌그러지는 웨이브폼을 ZAP으로',en:'Crushed waveform as ZAP',draw:drawCrush}, crushc:{ko:'찌그러지는 웨이브폼을 ZAP으로, 가운데 맞춤',en:'Crushed waveform as ZAP, centred',draw:drawCrushC},
          forks:{ko:'갈라지는 번개',en:'Bolt that grows forks',draw:drawForks}, curve:{ko:'꺾이는 곡선',en:'Curve that flattens',draw:drawCurve},
          needle:{ko:'바늘 미터',en:'Needle',draw:drawNeedle}, eye:{ko:'펴지는 부채',en:'Fan that opens',draw:drawEye,own:1} } };

    /* draw the panel area vp = {vx, vy, vw, vh} (1x panel px) into the canvas at (dx, dy), s canvas px per panel px */
    function draw(cx,st,vp){ cx.save(); cx.setTransform(1,0,0,1,0,0);
      cx.drawImage(img.bg,(vp.vx-S[0])*K,(vp.vy-S[1])*K,vp.vw*K,vp.vh*K,vp.dx,vp.dy,vp.vw*vp.s,vp.vh*vp.s);
      cx.beginPath(); cx.rect(vp.dx,vp.dy,vp.vw*vp.s,vp.vh*vp.s); cx.clip();
      cx.setTransform(vp.s,0,0,vp.s,vp.dx-vp.vx*vp.s,vp.dy-vp.vy*vp.s); ss=vp.s; HEAT=!!(st.col&&st.col.mode==='heat'); STAGE=st.stage||(st.col&&st.col.stage)||1;
      ['L','T','Z'].forEach(function(k){ var d=DIRS[k][st.dir[k]]; if(!d) return; cx.save(); d.draw(cx,st[k],st.m,CEN[k],colourFor(st,k,d.own)); cx.restore(); });
      cx.restore(); }
    return {draw:draw, DIRS:DIRS, CEN:CEN, strip:S, STAGES:STG, DEEP:DEEP, PICK:{L:'needle',T:'eqstage',Z:'boltbeat'}, PICK_COL:{mode:'heat'}, PICK_BEFORE:{L:'bolt',T:'sharp',Z:'steps'}};
  };
})(typeof window!=='undefined'?window:this);
