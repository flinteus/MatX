const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../www/theme.js');
const Charts=require('../www/chart.js');
function luminance(hex){
  const rgb=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255);
  return rgb.map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
}
function ratio(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
const contrastPairs=[
 ['text','bg'],['text','surface'],['text','surface-2'],['muted','bg'],['muted','surface'],['muted','surface-2'],
 ['muted','nav'],['muted','selected'],['accent','bg'],['accent','surface'],['accent','selected'],['accent','pill'],
 ['accent','nav-active'],['on-accent','accent'],['selected-muted','selected'],['placeholder','surface'],
 ['hero-text','hero-bg'],['hero-text','hero-glow'],['text','hero-glow'],['accent','hero-glow'],
 ['safe','trend-safe'],['danger','trend-danger'],['muted','trend-neutral'],['safe','surface'],['danger','surface'],['chart-accuracy','surface']
];
test('seven palettes and both light/dark color schemes',()=>{
  assert.deepEqual(Object.keys(T.THEMES),['dark','light','violet','ocean','cream','pink','darkPink']);
  assert.equal(T.THEMES.light.scheme,'light');assert.equal(T.THEMES.cream.scheme,'light');assert.equal(T.THEMES.pink.scheme,'light');
  for(const id of ['dark','violet','ocean','darkPink'])assert.equal(T.THEMES[id].scheme,'dark');
  const keys=Object.keys(T.THEMES.dark.palette).sort();
  for(const t of Object.values(T.THEMES))assert.deepEqual(Object.keys(t.palette).sort(),keys);
});
for(const [id,t] of Object.entries(T.THEMES)){
  test(id+': text, keypad, hero, controls, chart labels and category contrast >= 4.5:1',()=>{
    for(const [a,b] of contrastPairs)assert.ok(ratio(t.palette[a],t.palette[b])>=4.5, id+' '+a+'/'+b+' = '+ratio(t.palette[a],t.palette[b]));
    for(const icon of ['mint','pink','lavender','blue','yellow','orange','teal','rose'])assert.ok(ratio(t.palette[icon+'-fg'],t.palette[icon+'-bg'])>=4.5);
  });
}
test('theme preferences persist without touching training history, invalid values and unavailable storage fallback',()=>{
  const data=new Map([['matx.history.v1','[{"id":"old"}]']]);
  const store={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
  assert.equal(T.loadTheme(store),'dark');
  for(const id of Object.keys(T.THEMES)){
    assert.equal(T.saveTheme(store,id),true);assert.equal(T.loadTheme(store),id);
    assert.equal(data.get('matx.history.v1'),'[{"id":"old"}]');
  }
  store.setItem(T.STORAGE_KEY,'invalid');assert.equal(T.loadTheme(store),'dark');
  assert.equal(T.loadTheme(null),'dark');assert.equal(T.saveTheme(null,'violet'),false);
  const blocked={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
  assert.equal(T.loadTheme(blocked),'dark');assert.equal(T.saveTheme(blocked,'ocean'),false);
});
test('applying themes changes root colors, scheme and browser metadata',()=>{
  const values={},meta={};
  const doc={documentElement:{dataset:{},style:{setProperty:(k,v)=>values[k]=v}},querySelector:selector=>({setAttribute:(key,value)=>meta[selector]=value})};
  for(const id of Object.keys(T.THEMES)){
    const t=T.THEMES[id];
    assert.equal(T.applyTheme(doc,id),id);
    assert.equal(doc.documentElement.dataset.theme,id);
    assert.equal(doc.documentElement.style.colorScheme,t.scheme);
    assert.equal(meta['meta[name="theme-color"]'],t.palette.bg);
    assert.equal(meta['meta[name="color-scheme"]'],t.scheme);
    assert.equal(values['--accent'],t.palette.accent);
    for(const [k,v] of Object.entries(t.palette))assert.equal(values['--'+k],v);
  }
  assert.equal(T.applyTheme(doc,'unknown'),'dark');
});
test('both charts receive palette colors in every theme',()=>{
  const series={start:1,end:3,days:[{day:1,averageMs:4000,accuracy:50},{day:3,averageMs:2000,accuracy:90}]};
  for(const id of Object.keys(T.THEMES))for(const metric of ['speed','accuracy']){
    const used=new Set();
    const ctx=new Proxy({},{
      set(o,k,v){if(k==='fillStyle'||k==='strokeStyle')used.add(v);o[k]=v;return true;},
      get(o,k){if(k==='measureText')return x=>({width:x.length*6});return typeof o[k]!=='undefined'?o[k]:()=>{};}
    });
    const canvas={getContext:()=>ctx};
    const palette=T.chartColors(id);
    assert.ok(Charts.draw(canvas,series,metric,3,300,166,1,palette));
    for(const v of [palette[metric],palette.grid,palette.labels,palette.guide,palette.surface])assert.ok(used.has(v));
  }
});
