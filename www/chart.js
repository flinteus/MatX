/* MatX daily progress chart. Canvas, no external libraries. */
(function(root,factory){
  const api=factory();
  if (typeof module==='object' && module.exports) module.exports=api;
  else root.MatXChart=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const COLORS={speed:'#c9f96d',accuracy:'#9bbdff',grid:'#363c4d',labels:'#9da5b7',guide:'#667084',surface:'#1b1e29'};
  const dateText=day=>{
    const d=new Date(day*86400000);
    return String(d.getUTCDate()).padStart(2,'0')+'.'+String(d.getUTCMonth()+1).padStart(2,'0');
  };
  const fullDate=day=>{
    const d=new Date(day*86400000);
    return dateText(day)+'.'+d.getUTCFullYear();
  };
  function niceStep(value){
    const magnitude=10**Math.floor(Math.log10(Math.max(value,0.1)));
    return ([1,2,2.5,5,10].find(n=>n*magnitude>=value)||10)*magnitude;
  }
  function geometry(series,metric,width,height){
    const left=43, right=18, top=15, bottom=28;
    const plotWidth=Math.max(1,width-left-right), plotHeight=Math.max(1,height-top-bottom);
    const value=metric==='speed' ? d=>d.averageMs/1000 : d=>d.accuracy;
    const maximum=series.days.reduce((m,d)=>Math.max(m,value(d)),0);
    const step=metric==='speed'?niceStep(Math.max(1,maximum)*1.06/4):25;
    const max=step*4, span=series.end-series.start;
    const x=day=>left+(span ? (day-series.start)/span : 0.5)*plotWidth;
    const y=v=>top+plotHeight*(1-v/max);
    // Evenly spaced calendar ticks; use the real start and end dates.
    const count=Math.min(4,span+1);
    const dates=span===0?[series.start]:[...new Set(Array.from({length:count},(_,i)=>Math.round(series.start+span*i/(count-1))))];
    return {left,right,top,bottom,plotWidth,plotHeight,max,step,x,y,dates,points:series.days.map(d=>({day:d.day,x:x(d.day),y:y(value(d)),value:value(d)}))};
  }
  function draw(canvas,series,metric,selectedDay,width,height,dpr=1,palette=COLORS){
    const w=Math.max(180,width),h=Math.max(130,height);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    const ctx=canvas.getContext('2d');
    if(!ctx)return null;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const g=geometry(series,metric,w,h), color=palette[metric];
    const axisText=metric==='accuracy'?v=>v+'%':v=>Number(v.toFixed(2)).toLocaleString('ru-RU',{maximumFractionDigits:2})+' с';
    ctx.clearRect(0,0,w,h);
    ctx.font='11px system-ui, sans-serif';ctx.textBaseline='middle';
    ctx.lineWidth=1;ctx.textAlign='right';
    for(let i=0;i<=4;i++){
      const v=g.step*i, y=g.y(v);
      ctx.strokeStyle=palette.grid;ctx.beginPath();ctx.moveTo(g.left,y);ctx.lineTo(w-g.right,y);ctx.stroke();
      ctx.fillStyle=palette.labels;ctx.fillText(axisText(v),g.left-7,y);
    }
    ctx.textAlign='center';ctx.textBaseline='top';
    g.dates.forEach(day=>{
      const x=g.x(day);
      ctx.fillStyle=palette.labels;
      const text=dateText(day), half=ctx.measureText(text).width/2;
      ctx.fillText(text,Math.max(half+1,Math.min(w-half-1,x)),h-g.bottom+9);
    });
    const pts=g.points, selected=pts.find(p=>p.day===selectedDay);
    if(selected){
      ctx.strokeStyle=palette.guide;ctx.setLineDash([3,4]);ctx.beginPath();
      ctx.moveTo(selected.x,g.top);ctx.lineTo(selected.x,h-g.bottom);ctx.stroke();ctx.setLineDash([]);
    }
    ctx.strokeStyle=color;ctx.lineWidth=2.3;ctx.lineJoin='round';ctx.lineCap='round';
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i];
      ctx.setLineDash(b.day-a.day>1?[5,5]:[]);
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    }
    ctx.setLineDash([]);
    pts.forEach(p=>{
      ctx.beginPath();ctx.arc(p.x,p.y,pts.length>60?2:3.3,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
    });
    if(selected){
      ctx.beginPath();ctx.arc(selected.x,selected.y,6,0,Math.PI*2);ctx.fillStyle=palette.surface;ctx.fill();
      ctx.lineWidth=2.6;ctx.strokeStyle=color;ctx.stroke();
      ctx.beginPath();ctx.arc(selected.x,selected.y,2.7,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
    }
    return g;
  }
  function nearestDay(series,metric,width,height,x){
    const g=geometry(series,metric,width,height);
    if(!g.points.length)return null;
    return g.points.reduce((best,p)=>Math.abs(p.x-x)<Math.abs(best.x-x)?p:best,g.points[0]).day;
  }
  return {dateText,fullDate,geometry,draw,nearestDay};
});
