// Requiere el servidor de desarrollo en :3000 (usa window.__faro, que solo existe en desarrollo) y playwright-core.
// Uso: node grabar.cjs [toma …]   (sin argumentos graba todas)
// Graba tomas reales del Undefined 3D World con una cámara guiada (keyframes) y las guarda como .webm.
const {chromium}=require('playwright-core');
const OUT=require('path').resolve(__dirname,'tomas');
const P=Math.PI;
const TOMAS={
  balcon:{nivel:'linterna',dur:5,k:[[0,24,30.35,P/2-0.35,-60],[1,24,30.4,P/2+0.1,-150]]},
  robot:{nivel:'isla',dur:5.5,k:[[0.000,65.775,23.008,0.349,28.0],[0.125,66.124,22.337,0.611,26.2],[0.250,66.636,21.778,0.873,24.5],[0.375,67.274,21.372,1.134,22.8],[0.500,67.996,21.144,1.396,21.0],[0.625,68.753,21.111,1.658,19.2],[0.750,69.492,21.275,1.920,17.5],[0.875,70.163,21.624,2.182,15.8],[1.000,70.722,22.136,2.443,14.0]]},
  podio:{nivel:'isla',dur:5,k:[[0,72.6,21.2,-2.25,4],[1,70.3,19.7,-P/2,8]]},
  futuro:{nivel:'isla',dur:5,k:[[0,65.5,27.0,0.55,0],[0.5,68.5,28.2,0.7,-2],[1,70.5,27.4,1.05,-6]]},
  linterna:{nivel:'linterna',dur:5.5,k:[[0,24,25.6,P/2-0.7,4],[0.45,24,26.6,P/2+0.25,2],[0.75,24,29.2,P/2,-20],[1,24,30.4,P/2,-75]]},
  faro:{nivel:'isla',dur:5.5,k:[[0,24,46.5,-P/2,90],[1,24,40.5,-P/2,55]]},
  puente:{nivel:'isla',dur:6.5,k:[[0,25.5,43.6,0.05,10],[0.55,36,43.6,0.08,5],[1,42.5,46.5,0.75,0]]},
  comunidad:{nivel:'isla',dur:6,k:[[0,43.2,49.0,0.65,0],[0.6,45.4,51.8,0.85,-3],[1,46.4,53.6,0.55,-3]]},
  hackmethon:{nivel:'isla',dur:5.5,k:[[0,55,23.6,0,12],[1,64.5,23.8,0.02,8]]},
};
(async()=>{
  const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-gpu-rasterization','--ignore-gpu-blocklist']});
  const solo=process.argv.slice(2);
  for(const [nombre,t] of Object.entries(TOMAS)){
    if(solo.length&&!solo.includes(nombre))continue;
    const ctx=await b.newContext({viewport:{width:1280,height:800},recordVideo:{dir:OUT+'/crudo',size:{width:1280,height:800}}});
    const p=await ctx.newPage();
    await p.goto('http://localhost:3000/3d');await p.waitForTimeout(2500);
    await p.getByRole('button',{name:/Entrar en la página/}).click();await p.waitForTimeout(400);
    // El mundo a pantalla completa, sin la interfaz (barra, avisos, botón de usar).
    await p.addStyleTag({content:'.u3d{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important;z-index:99999;margin:0!important}.u3d-hud,.u3d-aviso,.u3d-toast,.u3d-tactil,nextjs-portal{display:none!important}html,body{overflow:hidden}'});
    await p.evaluate(({t})=>{const s=window.__faro;s.nivel=t.nivel;s.proximoRayo=s.t+2.5;s.mapa=false;
      const k=t.k,[,x,y,a,pi]=k[0];Object.assign(s,{x,y,ang:a,pitch:pi,fundido:0});
      window.__toma={t,inicio:null};
      const ease=u=>u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
      const paso=(ahora)=>{const T=window.__toma;if(T.inicio===null)return requestAnimationFrame(paso);
        let u=Math.min(1,(ahora-T.inicio)/1000/T.t.dur);let i=0;while(i<k.length-2&&u>k[i+1][0])i++;
        const [u0,x0,y0,a0,p0]=k[i],[u1,x1,y1,a1,p1]=k[i+1];const f=ease(Math.max(0,Math.min(1,(u-u0)/(u1-u0))));
        Object.assign(s,{x:x0+(x1-x0)*f,y:y0+(y1-y0)*f,ang:a0+(a1-a0)*f,pitch:p0+(p1-p0)*f});
        if(u<1)requestAnimationFrame(paso)};
      requestAnimationFrame(paso)},{t});
    await p.waitForTimeout(1200); // que se acomode (letreros, capa nítida) antes de grabar la toma
    const marca=await p.evaluate(()=>{window.__toma.inicio=performance.now();return Date.now()});
    const fps=await p.evaluate((d)=>new Promise(r=>{let n=0;const t0=performance.now();const f=()=>{n++;if(performance.now()-t0<d*1000)requestAnimationFrame(f);else r(n/d)};requestAnimationFrame(f)}),t.dur+0.3);
    const v=p.video();await ctx.close();
    const ruta=await v.path();require('fs').renameSync(ruta,`${OUT}/${nombre}.webm`);
    require('fs').writeFileSync(`${OUT}/${nombre}.json`,JSON.stringify({offset:(marca-0)/1000,dur:t.dur}));
    console.log(nombre,'fps aprox',fps.toFixed(1));
  }
  await b.close();
})();
