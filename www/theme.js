/* MatX appearance: one palette for all screens, chart colors and previews. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else {
    root.MatXThemes=api;
    api.applyTheme(root.document,api.loadTheme(api.storageFor(root)));
  }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const STORAGE_KEY='matx.theme.v1';
  const darkIcons={
    'mint-fg':'#a4e8bd','mint-bg':'#293d35','pink-fg':'#f1a9bd','pink-bg':'#442e39',
    'lavender-fg':'#c6b7ff','lavender-bg':'#36324e','blue-fg':'#a9c7ff','blue-bg':'#2c394f',
    'yellow-fg':'#f5d276','yellow-bg':'#443d2b','orange-fg':'#f7b994','orange-bg':'#47382f',
    'teal-fg':'#8ee4e3','teal-bg':'#294447','rose-fg':'#f5a6c8','rose-bg':'#452c42'
  };
  const lightIcons={
    'mint-fg':'#22663e','mint-bg':'#dcefe1','pink-fg':'#96385d','pink-bg':'#f9dce8',
    'lavender-fg':'#59409a','lavender-bg':'#e9e2fc','blue-fg':'#28559b','blue-bg':'#dce9ff',
    'yellow-fg':'#735510','yellow-bg':'#f6e8b8','orange-fg':'#94451e','orange-bg':'#fbe2d2',
    'teal-fg':'#15616a','teal-bg':'#d8f0ee','rose-fg':'#94355f','rose-bg':'#f8dfea'
  };
  function theme(label,note,scheme,palette){
    return Object.freeze({label,note,scheme,palette:Object.freeze({...palette,...(scheme==='light'?lightIcons:darkIcons)})});
  }
  const THEMES=Object.freeze({
    dark:theme('Тёмная','Лаймовый акцент','dark',{
      outer:'#0c0e14',bg:'#11131b',surface:'#1b1e29','surface-2':'#252a38',line:'#323747',text:'#f5f6fa',muted:'#a7afc1',accent:'#c9f96d','on-accent':'#141a0c',
      danger:'#ff9398',safe:'#8de5ad',selected:'#263327','selected-border':'#819e4c','selected-muted':'#c1e49b',
      'control-border':'#566074','key-border':'#333a4b','key-pressed':'#424c61',nav:'#161924','nav-active':'#242d23',
      pill:'#29372a',placeholder:'#a0a9ba','hero-bg':'#253228','hero-glow':'#39532f','hero-border':'#486034','hero-text':'#d3ddce',
      shadow:'#0005',scrim:'#080a10de','trend-neutral':'#303748','trend-safe':'#294135','trend-danger':'#462e38',
      'chart-accuracy':'#9bbdff','chart-grid':'#363c4d','chart-guide':'#667084'
    }),
    light:theme('Светлая','Чистый белый и синий','light',{
      outer:'#e5eaf1',bg:'#f3f5f9',surface:'#ffffff','surface-2':'#e8edf5',line:'#cbd5e1',text:'#17243a',muted:'#53627a',accent:'#2459b5','on-accent':'#ffffff',
      danger:'#b1243a',safe:'#236b41',selected:'#e3ecff','selected-border':'#426ebd','selected-muted':'#3e5e91',
      'control-border':'#8b9bb1','key-border':'#c6d1e1','key-pressed':'#d6e2f6',nav:'#ffffff','nav-active':'#e1eaff',
      pill:'#e3ecff',placeholder:'#65758c','hero-bg':'#e4edff','hero-glow':'#cddffc','hero-border':'#a3b8df','hero-text':'#435977',
      shadow:'#31466625',scrim:'#1929409c','trend-neutral':'#e8edf5','trend-safe':'#dcefe2','trend-danger':'#f9dce2',
      'chart-accuracy':'#087b70','chart-grid':'#d2dce8','chart-guide':'#8297b1'
    }),
    violet:theme('Фиолетовая','Мягкая лаванда','dark',{
      outer:'#100c1e',bg:'#191329',surface:'#251c36','surface-2':'#332744',line:'#483958',text:'#f7f3ff',muted:'#bcb1d0',accent:'#d0b4ff','on-accent':'#281644',
      danger:'#ff9caa',safe:'#98edb8',selected:'#382a50','selected-border':'#a58cdd','selected-muted':'#dbccff',
      'control-border':'#72618c','key-border':'#504164','key-pressed':'#50406b',nav:'#20182f','nav-active':'#39294e',
      pill:'#392b50',placeholder:'#aa9abc','hero-bg':'#352746','hero-glow':'#4b3568','hero-border':'#745697','hero-text':'#e6d9fc',
      shadow:'#0006',scrim:'#100b1bde','trend-neutral':'#3a304b','trend-safe':'#28473f','trend-danger':'#503044',
      'chart-accuracy':'#8ae6d8','chart-grid':'#4d405f','chart-guide':'#8c78a9'
    }),
    ocean:theme('Океан','Бирюзовый акцент','dark',{
      outer:'#07161e',bg:'#0c202a',surface:'#152d39','surface-2':'#1f3b49',line:'#365260',text:'#effafb',muted:'#adc6cf',accent:'#83e8dc','on-accent':'#102e31',
      danger:'#ffa1a6',safe:'#9ce9bd',selected:'#214743','selected-border':'#65b6ac','selected-muted':'#a3e6dc',
      'control-border':'#608597','key-border':'#3b5a69','key-pressed':'#345666',nav:'#112934','nav-active':'#1d4546',
      pill:'#204541',placeholder:'#9ab9c5','hero-bg':'#1b3c41','hero-glow':'#285655','hero-border':'#447976','hero-text':'#d0eae6',
      shadow:'#0006',scrim:'#07171fde','trend-neutral':'#284351','trend-safe':'#254a3e','trend-danger':'#513642',
      'chart-accuracy':'#a9c6ff','chart-grid':'#355462','chart-guide':'#7194a1'
    }),
    cream:theme('Кремовая','Тёплый песок и терракота','light',{
      outer:'#eee5d7',bg:'#f7efe3',surface:'#fffaf3','surface-2':'#f1e4d4',line:'#ddcbb9',text:'#382c23',muted:'#6d5b4b',accent:'#904015','on-accent':'#ffffff',
      danger:'#a6293c',safe:'#2e6943',selected:'#f6dfca','selected-border':'#b77a4e','selected-muted':'#7a4e2d',
      'control-border':'#a6917e','key-border':'#dac8b4','key-pressed':'#ead4bf',nav:'#fffaf3','nav-active':'#f5dfc9',
      pill:'#f5e1ce',placeholder:'#836d59','hero-bg':'#f6e4d0','hero-glow':'#ecd1b6','hero-border':'#d4ab85','hero-text':'#694d37',
      shadow:'#654b3126',scrim:'#332419a8','trend-neutral':'#f0e2d0','trend-safe':'#e0eedf','trend-danger':'#f9dee2',
      'chart-accuracy':'#246b78','chart-grid':'#e3cfb9','chart-guide':'#a99077'
    }),
    pink:theme('Розовая','Розовое молоко и малина','light',{
      outer:'#f3dfe7',bg:'#fff0f5',surface:'#fff9fb','surface-2':'#f8e1eb',line:'#eac6d5',text:'#442039',muted:'#775068',accent:'#9e245c','on-accent':'#ffffff',
      danger:'#a22743',safe:'#266648',selected:'#f8d8e6','selected-border':'#b8507c','selected-muted':'#783853',
      'control-border':'#ad7f95','key-border':'#e4bfd0','key-pressed':'#edc3d5',nav:'#fff9fb','nav-active':'#f8d8e6',
      pill:'#f8d8e6',placeholder:'#855b70','hero-bg':'#f9dce8','hero-glow':'#f5c9da','hero-border':'#d99ab4','hero-text':'#71374e',
      shadow:'#7a36502a',scrim:'#3f1834a8','trend-neutral':'#f8e1eb','trend-safe':'#ddefe2','trend-danger':'#f8dbe2',
      'chart-accuracy':'#286e7d','chart-grid':'#eac6d5','chart-guide':'#b1849a'
    }),
    darkPink:theme('Тёмно-розовая','Ночная роза','dark',{
      outer:'#130b12',bg:'#1c111b',surface:'#2a1b29','surface-2':'#392637',line:'#50364a',text:'#fff0f8',muted:'#c8a9bf',accent:'#ff8fc4','on-accent':'#301224',
      danger:'#ff9aaa',safe:'#92e8b3',selected:'#45273a','selected-border':'#c36e9a','selected-muted':'#f3bfd8',
      'control-border':'#92617e','key-border':'#51384b','key-pressed':'#573248',nav:'#241724','nav-active':'#44263a',
      pill:'#45273a',placeholder:'#c2a0b7','hero-bg':'#382136','hero-glow':'#552944','hero-border':'#8c4b74','hero-text':'#f4ccdf',
      shadow:'#0006',scrim:'#130a13de','trend-neutral':'#3e2b3c','trend-safe':'#284139','trend-danger':'#502b3e',
      'chart-accuracy':'#9ce4db','chart-grid':'#51374b','chart-guide':'#a47894'
    })
  });
  const normalize=id=>typeof id==='string'&&Object.hasOwn(THEMES,id)?id:'dark';
  function storageFor(host){try{return host.localStorage||null;}catch{return null;}}
  function loadTheme(storage){try{return normalize(storage?.getItem(STORAGE_KEY));}catch{return 'dark';}}
  function saveTheme(storage,id){
    if(!storage)return false;
    try{storage.setItem(STORAGE_KEY,normalize(id));return true;}catch{return false;}
  }
  function applyTheme(document,id){
    const safeId=normalize(id),t=THEMES[safeId],root=document.documentElement;
    root.dataset.theme=safeId;
    root.style.colorScheme=t.scheme;
    for(const [key,value] of Object.entries(t.palette))root.style.setProperty('--'+key,value);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',t.palette.bg);
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content',t.scheme);
    return safeId;
  }
  function chartColors(id){
    const p=THEMES[normalize(id)].palette;
    return {speed:p.accent,accuracy:p['chart-accuracy'],grid:p['chart-grid'],labels:p.muted,guide:p['chart-guide'],surface:p.surface};
  }
  return {THEMES,STORAGE_KEY,normalize,storageFor,loadTheme,saveTheme,applyTheme,chartColors};
});
