const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '../www');
const read = f => fs.readFileSync(path.join(root,f));
function worker({fail=false}={}) {
  const handlers = {}, saved = new Map(), deleted = [];
  let claimed = false, network = 0;
  const sw = {
    location: {href:'https://example.test/matx/sw.js'},
    addEventListener(name, fn) {handlers[name]=fn;},
    clients: {async claim(){claimed=true;}}
  };
  const caches = {
    async open(name) {
      if(!saved.has(name))saved.set(name,new Map());
      const entries=saved.get(name);
      return {async addAll(requests){if(fail)throw Error('load failed');for(const request of requests)entries.set(request.url,`cached:${request.url}`);},async match(key){return entries.get(key);}};
    },
    async keys(){return [...saved.keys()];},
    async delete(name){deleted.push(name);return saved.delete(name);}
  };
  vm.runInNewContext(read('sw.js').toString(), {self:sw,caches,URL,Request,fetch:async r=>{network++;return `network:${r.url}`;}});
  function trigger(name, key, fields={}) {let result;handlers[name]({...fields,[key]:value=>{result=value;}});return result;}
  return {saved,deleted,caches,get claimed(){return claimed;},get network(){return network;},
    install:()=>trigger('install','waitUntil'),activate:()=>trigger('activate','waitUntil'),
    fetch:(url,mode='same-origin',method='GET')=>trigger('fetch','respondWith',{request:{url,mode,method}})};
}
test('manifest has standalone mode, relative paths and existing icons at specified sizes',()=>{
  const m=JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.display,'standalone');assert.equal(m.start_url,'./');assert.equal(m.scope,'./');
  assert.deepEqual(m.icons.map(i=>i.purpose),['any','any','maskable']);
  for(const i of m.icons){const b=read(i.src),[w,h]=i.sizes.split('x').map(Number);assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h);}
  assert.match(read('index.html').toString(),/rel="manifest" href="manifest.webmanifest"/);
});
test('service worker precaches all app files and serves offline home, direct index and scripts',async()=>{
  const w=worker();await w.install();const [[,entries]]=w.saved;
  for(const f of ['styles.css','theme.js','game.js','chart.js','pwa.js','app.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable.png','icons/apple-touch-icon.png']) {
    assert(entries.has('https://example.test/matx/'+f));assert(fs.existsSync(path.join(root,f)));
  }
  await w.activate();assert(w.claimed);
  for(const route of ['','index.html','?source=home'])assert.equal(await w.fetch('https://example.test/matx/'+route,'navigate'),'cached:https://example.test/matx/');
  assert.equal(await w.fetch('https://example.test/matx/game.js'),'cached:https://example.test/matx/game.js');assert.equal(w.network,0);
});
test('activation only deletes obsolete MatX caches, not unrelated data',async()=>{
  const w=worker();await w.caches.open('matx-shell-0.6.0');await w.caches.open('other-app');await w.install();await w.activate();
  assert.deepEqual(w.deleted,['matx-shell-0.6.0']);assert(w.saved.has('other-app'));assert(w.saved.has('matx-shell-0.7.0'));
});
test('failed shell install is rejected and leaves old cache intact',async()=>{
  const w=worker({fail:true});await w.caches.open('matx-shell-0.6.0');await assert.rejects(w.install(),/load failed/);assert(w.saved.has('matx-shell-0.6.0'));assert(!w.saved.has('matx-shell-0.7.0'));
});
test('unrelated origins, URLs and non-GET requests are not intercepted',async()=>{
  const w=worker();await w.install();
  assert.equal(w.fetch('https://other.test/matx/game.js'),undefined);assert.equal(w.fetch('https://example.test/matx/admin','navigate'),undefined);assert.equal(w.fetch('https://example.test/matx/game.js','same-origin','POST'),undefined);
});
