const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../www/game.js');
const numeric = s => Number(s.replace('−','-'));
function verify(q) {
  let a,b;
  switch(q.category) {
    case 'add': [a,b]=q.prompt.split(' + ').map(Number); assert.equal(q.answer,a+b); break;
    case 'sub': [a,b]=q.prompt.split(' − ').map(Number); assert.equal(q.answer,a-b); break;
    case 'mul': [a,b]=q.prompt.split(' × ').map(Number); assert.equal(q.answer,a*b); break;
    case 'div': [a,b]=q.prompt.split(' ÷ ').map(Number); assert.notEqual(b,0); assert.equal(a%b,0); assert.equal(q.answer,a/b); break;
    case 'root': assert.equal(q.answer**2,Number(q.prompt.slice(1))); assert.ok(q.answer>=0); break;
    case 'eq': {
      const [,co,sign,constant,rhs] = q.prompt.match(/^(\d*)x(?: ([+−]) (\d+))? = (-?\d+)$/);
      assert.equal((co?Number(co):1)*q.answer+(sign==='−'?-1:1)*Number(constant||0),numeric(rhs));
      break;
    }
    case 'pow': {
      const [,base,exp]=q.prompt.match(/^(\d+|\(−\d+\))([²³⁴⁵])$/);
      assert.equal(q.answer,numeric(base.replace(/[()]/g,''))**({2:2,'²':2,'³':3,'⁴':4,'⁵':5}[exp]));
      break;
    }
    case 'log': {
      const [,baseSub,value]=q.prompt.match(/^log([₀₁₂₃₄₅₆₇₈₉]+) (\d+)$/);
      const base=Number([...baseSub].map(c=>'₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).join(''));
      assert.ok(base>1 && Number(value)>0);
      assert.equal(base**q.answer,Number(value));
      break;
    }
    case 'nthRoot': {
      const [,exp,value]=q.prompt.match(/^([³⁴⁵])√(\d+|\(−\d+\))$/);
      const power={'³':3,'⁴':4,'⁵':5}[exp];
      assert.equal(q.answer**power,numeric(value.replace(/[()]/g,'')));
      if(power%2===0)assert.ok(q.answer>=0);
      break;
    }
    case 'expEq': {
      const [,base,exponent,rhs]=q.prompt.match(/^(\d+)([⁰¹²³⁴⁵⁶⁷⁸⁹ˣ⁺⁻]+) = (\d+)$/);
      const plain=[...exponent].map(c=>Object.fromEntries([...('⁰¹²³⁴⁵⁶⁷⁸⁹ˣ⁺⁻')].map((c,i)=>[c,'0123456789x+-'[i]]))[c]).join('');
      const [,co,constant]=plain.match(/^(\d*)x([+-]\d+)?$/);
      const k=Number(co||1),offset=Number(constant||0),power=k*q.answer+offset;
      assert.ok(Number(base)>1 && Number(rhs)>0 && k>0);
      assert.ok(Number.isInteger(power) && power>=0);
      assert.equal(Number(base)**power,Number(rhs));
      break;
    }
    case 'quad': {
      const [,ps,pn,qs,qn]=q.prompt.match(/^x²(?: ([+−]) (\d*)x)?(?: ([+−]) (\d+))? = 0$/);
      const p=ps?(ps==='−'?-1:1)*Number(pn||1):0, constant=qs?(qs==='−'?-1:1)*Number(qn):0;
      assert.equal(q.answer.length,2);
      assert.ok(q.answer.every(Number.isInteger));
      assert.notEqual(q.answer[0],q.answer[1]);
      q.answer.forEach(x=>assert.equal(x*x+p*x+constant,0));
      assert.equal(q.answer[0]+q.answer[1]||0,-p||0); // avoid strict signed-zero mismatch
      assert.equal(q.answer[0]*q.answer[1]||0,constant||0);
      return;
    }
  }
  assert.ok(Number.isInteger(q.answer));
  assert.ok(Math.abs(q.answer)<=9999999);
}
for (const c of M.CATEGORIES) for (const level of Object.keys(M.LEVELS)) {
  test(c.id+' '+level+': 500 generated examples',()=>{
    for(let i=0;i<500;i++) verify(M.generate(c.id,level));
    verify(M.generate(c.id,level,()=>0)); verify(M.generate(c.id,level,()=>0.999999));
  });
}
test('dynamic modes: min 5/10/20 and 1/2/4 tasks per selected type across levels',()=>{
  const ids=M.CATEGORIES.map(c=>c.id);
  for(const [key,mode] of Object.entries(M.MODES)){
    assert.equal(mode.perType,{quick:1,standard:2,marathon:4}[key]);
    assert.equal(mode.minTasks,{quick:5,standard:10,marathon:20}[key]);
    for(const level of Object.keys(M.LEVELS))for(let size=1;size<=ids.length;size++){
      const selected=ids.slice(0,size);
      const questions=M.makeRound(selected,level,key);
      const total=Math.max(mode.minTasks,mode.perType*size);
      assert.equal(M.roundSize(selected,key),total);
      assert.equal(questions.length,total);
      questions.forEach(q=>{assert.ok(selected.includes(q.category));verify(q);});
      const counts=selected.map(id=>questions.filter(q=>q.category===id).length);
      assert.ok(counts.every(n=>n>=mode.perType));
      assert.ok(Math.max(...counts)-Math.min(...counts)<=1);
    }
  }
});
test('exact new counts for 1, 3, 5, 6, 8, 11 types; every selected type appears',()=>{
  const ids=M.CATEGORIES.map(c=>c.id);assert.equal(ids.length,11);
  const modes=Object.keys(M.MODES);
  for(const [size,expected] of [[1,[5,10,20]],[3,[5,10,20]],[5,[5,10,20]],[6,[6,12,24]],[8,[8,16,32]],[11,[11,22,44]]]){
    assert.deepEqual(modes.map(mode=>M.roundSize(ids.slice(0,size),mode)),expected);
    assert.deepEqual(modes.map(mode=>M.makeRound(ids.slice(0,size),'medium',mode).length),expected);
  }
  const quick=M.makeRound(ids,'medium','quick');
  assert.equal(new Set(quick.map(q=>q.category)).size,11);
});
test('duplicate category selections are ignored; selected types are shuffled but never dropped',()=>{
  const selected=['add','root','eq','root','sub','mul'];
  for(const [key,mode] of Object.entries(M.MODES)){
    const questions=M.makeRound(selected,'hard',key);
    assert.equal(questions.length,5*mode.perType);
    for(const id of new Set(selected))assert.equal(questions.filter(q=>q.category===id).length,mode.perType);
  }
  const first=M.makeRound(selected,'medium','quick',()=>0).map(q=>q.category);
  const second=M.makeRound(selected,'medium','quick',()=>0.999999).map(q=>q.category);
  assert.notDeepEqual(first,second);
});
test('no categories: zero visible counts and no playable round; invalid arguments rejected',()=>{
  for(const mode of Object.keys(M.MODES)){
    assert.equal(M.roundSize([],mode),0);
    assert.throws(()=>M.makeRound([],'medium',mode));
  }
  assert.throws(()=>M.makeRound(['add'],'medium',25));
  assert.throws(()=>M.makeRound(['add'],'medium','unknown'));
  assert.throws(()=>M.makeRound(['unknown'],'medium','quick'));
  assert.throws(()=>M.makeRound(['add'],'unknown','quick'));
  assert.throws(()=>M.roundSize(['unknown'],'quick'));
});
test('dynamic count labels use correct Russian noun endings',()=>{
  for(const [n,label] of [[0,'0 заданий'],[1,'1 задание'],[2,'2 задания'],[4,'4 задания'],[8,'8 заданий'],[12,'12 заданий'],[21,'21 задание'],[24,'24 задания'],[32,'32 задания']])assert.equal(M.taskCountLabel(n),label);
});
test('legacy history fallback: known totals map to modes, other totals use quick',()=>{
  assert.equal(M.modeForCount(6),'quick');assert.equal(M.modeForCount(12),'standard');
  assert.equal(M.modeForCount(24),'marathon');assert.equal(M.modeForCount(18),'quick');
});
test('keypad sign/backspace/zero and input limit',()=>{
  let v=''; for(const k of ['-','1','2','delete','0']) v=M.editAnswer(v,k);
  assert.equal(v,'-10'); assert.equal(M.editAnswer(v,'-'),'10'); assert.equal(M.editAnswer('0','7'),'7');
  assert.equal(M.editAnswer('1234567','8'),'1234567'); assert.equal(M.editAnswer('1','delete'),'');
  assert.equal(M.isAnswer('-'),false); assert.equal(M.isAnswer(''),false); assert.equal(M.isAnswer('-0'),true);
});
test('summary includes wrong and skipped answers, time and categories',()=>{
  const q={category:'add',prompt:'1 + 1',answer:2}, b={category:'eq',prompt:'x = -2',answer:-2};
  const attempts=[M.attempt(q,'2',1000),M.attempt(q,'3',2000),M.attempt(b,null,3000), M.attempt(b,'-2',4000)];
  assert.deepEqual(M.summarize(attempts),{total:4,correct:2,wrong:2,timeMs:10000,accuracy:50,averageMs:2500});
  assert.equal(M.byCategory(attempts).length,2);
  assert.equal(M.byCategory(attempts)[0].averageMs,1500);
  assert.equal(M.byCategory(attempts)[1].accuracy,50);
  assert.equal(M.formatTime(65000),'01:05');
  assert.equal(M.formatSeconds(2500),'2,5 с');
});
const Charts=require('../www/chart.js');
const localDate=(y,m,d,h=12)=>new Date(y,m-1,d,h);
function dailySession(day,results,difficulty='medium'){
  return {date:localDate(2026,12,day).toISOString(),settings:{difficulty},attempts:results.map(([correct,durationMs])=>({correct,durationMs}))};
}
test('daily progress uses weighted totals across all completed sessions on one day',()=>{
  const history=[
    dailySession(14,[[true,1000]]),
    dailySession(14,[[false,3000],[false,5000],[true,3000]]),
    dailySession(16,[[true,2000],[true,4000]])
  ];
  const p=M.dailyProgress(history,7,localDate(2026,12,16));
  assert.equal(p.days.length,2);
  assert.deepEqual(p.days[0],{day:M.calendarDay(localDate(2026,12,14)),sessions:2,total:4,correct:2,timeMs:12000,averageMs:3000,accuracy:50});
  assert.equal(p.days[1].accuracy,100);
  assert.equal(p.days[1].averageMs,3000);
  assert.deepEqual(M.progressChange(p.days),{speedMs:0,accuracyPoints:50});
});
test('date ranges include today and exact day boundaries; gaps are not fake points',()=>{
  const history=[dailySession(1,[[true,1000]]),dailySession(9,[[false,2000]]),dailySession(10,[[true,1000]]),dailySession(16,[[true,2000]]),dailySession(17,[[true,3000]])];
  const today=localDate(2026,12,16);
  const recent=M.dailyProgress(history,7,today);
  assert.equal(recent.start,M.calendarDay(localDate(2026,12,10)));
  assert.equal(recent.end,M.calendarDay(today));
  assert.deepEqual(recent.days.map(d=>d.day),[10,16].map(d=>M.calendarDay(localDate(2026,12,d))));
  assert.equal(M.dailyProgress(history,30,today).days.length,4);
  assert.equal(M.dailyProgress(history,'all',today).start,M.calendarDay(localDate(2026,12,1)));
});
test('local dates group by calendar day and remain consecutive at month boundaries',()=>{
  const a=localDate(2026,11,30,23),b=localDate(2026,12,1,0);
  assert.equal(M.calendarDay(b)-M.calendarDay(a),1);
  assert.equal(Charts.fullDate(M.calendarDay(a)),'30.11.2026');
  assert.equal(Charts.fullDate(M.calendarDay(a.toISOString())),'30.11.2026');
});
test('daily difficulty filter, one day, empty data, invalid data',()=>{
  const history=[dailySession(12,[[false,2000]],'easy'),dailySession(12,[[true,1000]],'hard'),dailySession(13,[[true,1200]],'hard'),{date:'bad',attempts:[{correct:true,durationMs:1000}]}];
  const today=localDate(2026,12,16);
  const hard=M.dailyProgress(history,7,today,'hard');
  assert.equal(hard.days.length,2);
  assert.equal(hard.days[0].accuracy,100);
  assert.equal(hard.days[0].sessions,1);
  assert.deepEqual(M.progressChange(hard.days),{speedMs:200,accuracyPoints:0});
  assert.equal(M.progressChange(M.dailyProgress(history,7,today,'easy').days),null);
  assert.equal(M.dailyProgress(history,7,today,'medium').days.length,0);
  assert.equal(M.dailyProgress([],7,today).days.length,0);
});
test('chart geometry respects gaps, speed units, 0-100% accuracy and selection',()=>{
  const series=M.dailyProgress([dailySession(10,[[true,5000]]),dailySession(13,[[false,1000]]),dailySession(16,[[true,3000]])],7,localDate(2026,12,16));
  const g=Charts.geometry(series,'speed',300,166);
  assert.equal(g.points[0].value,5);
  assert.ok(g.max>=5);
  assert.ok(g.points[0].y<g.points[1].y);
  assert.ok(Math.abs((g.points[1].x-g.points[0].x)-(g.points[2].x-g.points[1].x))<0.0001);
  assert.equal(Charts.nearestDay(series,'speed',300,166,g.points[1].x),series.days[1].day);
  const accuracy=Charts.geometry(series,'accuracy',300,166);
  assert.equal(accuracy.max,100);
  assert.equal(accuracy.points[0].y,accuracy.top);
  assert.equal(accuracy.points[1].y,accuracy.top+accuracy.plotHeight);
});
test('single-day chart and zero-second answers have valid finite geometry',()=>{
  const series=M.dailyProgress([dailySession(16,[[true,0]])],'all',localDate(2026,12,16));
  const g=Charts.geometry(series,'speed',270,154);
  assert.equal(g.dates.length,1);
  assert.ok(g.max>0);
  assert.equal(g.points[0].x,g.left+g.plotWidth/2);
  assert.ok(Number.isFinite(g.points[0].y));
  assert.equal(Charts.nearestDay({...series,days:[]},'speed',270,154,100),null);
});
test('power levels: easy squares, medium squares/cubes, hard 3–5 with negative bases',()=>{
  for(let i=0;i<100;i++){
    assert.match(M.generate('pow','easy').prompt,/^\d+²$/);
    assert.match(M.generate('pow','medium').prompt,/^\d+[²³]$/);
    assert.match(M.generate('pow','hard').prompt,/^(?:\d+|\(−\d+\))[³⁴⁵]$/);
  }
  assert.equal(M.generate('pow','hard',()=>0).answer,-1331);
});
test('quadratic root input: switch fields, edit independently and submit only when both valid',()=>{
  const q={category:'quad',prompt:'x² − x − 6 = 0',answer:[-2,3]};
  let v=M.emptyAnswer(q);
  assert.deepEqual(v,['','']);
  assert.deepEqual(M.answerAction(q,v,0),{type:'disabled'});
  v=M.editQuestionAnswer(q,v,'-',0);
  assert.deepEqual(M.answerAction(q,v,0),{type:'disabled'});
  v=M.editQuestionAnswer(q,v,'2',0);
  assert.deepEqual(M.answerAction(q,v,0),{type:'next',index:1});
  assert.equal(M.isCompleteAnswer(q,v),false);
  v=M.editQuestionAnswer(q,v,'3',1);
  assert.deepEqual(v,['-2','3']);
  assert.deepEqual(M.answerAction(q,v,1),{type:'submit'});
  assert.equal(M.attempt(q,v,4200).correct,true);
  v=M.editQuestionAnswer(q,v,'delete',1);
  assert.deepEqual(v,['-2','']);
  assert.equal(M.isCompleteAnswer(q,v),false);
  assert.deepEqual(M.answerAction(q,['','3'],1),{type:'next',index:0});
  assert.deepEqual(M.answerAction(q,['-2',''],1),{type:'disabled'});
});
test('quadratic validation: reverse order, negative zero, duplicates, partial, skips and incorrect roots',()=>{
  const q={category:'quad',prompt:'x² − x − 6 = 0',answer:[-2,3]};
  for(const pair of [['-2','3'],['3','-2']])assert.equal(M.attempt(q,pair,500).correct,true);
  for(const pair of [['3','3'],['-2','-2'],['2','3'],['-2','']])assert.equal(M.attempt(q,pair,500).correct,false);
  assert.equal(M.attempt(q,null,50).given,null);
  assert.equal(M.attempt(q,null,50).correct,false);
  assert.equal(M.attempt({category:'quad',answer:[0,5]},['5','-0'],100).correct,true);
  assert.equal(M.formatAnswer([-2,3]),'−2; 3');
});
test('legacy numeric and new quadratic history survive serialization, category stats and daily progress',()=>{
  const old=M.attempt({category:'add',prompt:'2 + 3',answer:5},'5',1000);
  const quad={category:'quad',prompt:'x² − x − 6 = 0',answer:[-2,3]};
  const attempts=JSON.parse(JSON.stringify([old,M.attempt(quad,['3','-2'],3000),M.attempt(quad,['3','3'],5000),M.attempt(quad,null,4000)]));
  assert.ok(attempts.every(M.validStoredAttempt));
  assert.equal(M.validStoredAttempt({...attempts[1],given:3}),false);
  assert.equal(M.validStoredAttempt({...attempts[0],given:[5,5]}),false);
  const categories=M.byCategory(attempts);
  assert.equal(categories.length,2);
  assert.equal(categories[1].id,'quad');
  assert.equal(categories[1].total,3);
  assert.equal(categories[1].correct,1);
  const day=localDate(2026,12,16);
  const series=M.dailyProgress([{date:day.toISOString(),attempts}],7,day);
  assert.equal(series.days[0].total,4);
  assert.equal(series.days[0].accuracy,50);
  assert.equal(series.days[0].averageMs,3250);
});
test('new and old advanced categories alone or together can fill every mode',()=>{
 for(const ids of [['pow'],['quad'],['log'],['nthRoot'],['expEq'],['pow','quad'],['log','nthRoot','expEq']])for(const [key,mode] of Object.entries(M.MODES)){
  const r=M.makeRound(ids,'hard',key);
  assert.equal(r.length,Math.max(mode.minTasks,ids.length*mode.perType));r.forEach(verify);
  const counts=ids.map(id=>r.filter(q=>q.category===id).length);
  assert.ok(counts.every(n=>n>=mode.perType));
  assert.ok(Math.max(...counts)-Math.min(...counts)<=1);
 }
});
test('new categories accept exact numeric answers and join legacy history and charts',()=>{
 const old=M.attempt({category:'add',prompt:'2 + 3',answer:5},'5',1000);
 const attempts=[old];
 for(const id of ['log','nthRoot','expEq'])for(const level of Object.keys(M.LEVELS)){
   const q=M.generate(id,level,()=>0);verify(q);
   assert.equal(M.needsPair(q),false);
   const correct=M.attempt(q,String(q.answer),2000);
   assert.equal(correct.correct,true);
   assert.equal(M.attempt(q,String(q.answer+1),1000).correct,false);
   assert.equal(M.attempt(q,null,1000).given,null);
   attempts.push(correct);
 }
 const saved=JSON.parse(JSON.stringify(attempts));
 assert.ok(saved.every(M.validStoredAttempt));
 assert.equal(M.byCategory(saved).length,4);
 const today=new Date(2026,11,22,12);
 assert.equal(M.dailyProgress([{date:today.toISOString(),attempts:saved}],7,today).days[0].accuracy,100);
});
test('exponential equation difficulty increases with exponent complexity and stays within mental arithmetic bounds',()=>{
 for(let i=0;i<500;i++){
   const easy=M.generate('expEq','easy'),medium=M.generate('expEq','medium'),hard=M.generate('expEq','hard');
   for(const q of [easy,medium,hard])verify(q);
   assert.match(easy.prompt,/^[2-5]ˣ = \d+$/);
   assert.match(medium.prompt,/^[2-5]ˣ[⁺⁻][¹²³] = \d+$/);
   assert.match(hard.prompt,/^[2-4][²³]ˣ(?:[⁺⁻][¹²³])? = \d+$/);
   assert.ok(Number(hard.prompt.split(' = ')[1])<=65536);
 }
 assert.equal(M.generate('expEq','easy',()=>0).prompt,'2ˣ = 1');
 assert.equal(M.generate('expEq','medium',()=>0.999999).answer,3);
 const mediumRng=[0,.99,.99,0],negative=M.generate('expEq','medium',()=>mediumRng.shift());
 assert.equal(negative.prompt,'2ˣ⁺³ = 2');assert.equal(negative.answer,-2);
 const hardRng=[0,0,.99,.55],example=M.generate('expEq','hard',()=>hardRng.shift());
 assert.equal(example.prompt,'2²ˣ⁻¹ = 128');assert.equal(example.answer,4);
 const nth=M.generate('nthRoot','hard',()=>0);
 assert.equal(nth.answer,-2);assert.equal(nth.prompt,'³√(−8)');
 const examples=M.makeRound(['add'],'easy','marathon');
 assert.equal(examples.length,20);assert.ok(examples.every(q=>q.category==='add'));
});
test('archived power equations retain their original category, totals and answers; repeats use exponential equations',()=>{
 const old={category:'powEq',prompt:'x³ = 27',answer:3,given:3,correct:true,durationMs:1200};
 const newQuestion=M.generate('expEq','easy',()=>0);
 const fresh=M.attempt(newQuestion,String(newQuestion.answer),1400);
 assert.ok(M.validStoredAttempt(old));
 assert.ok(M.validStoredAttempt(fresh));
 assert.equal(M.CATEGORIES.length,11);
 assert.ok(!M.CATEGORIES.some(c=>c.id==='powEq'));
 assert.throws(()=>M.generate('powEq','easy'));
 assert.equal(M.categoryFor('powEq').label,'Степенные уравнения (архив)');
 assert.deepEqual(M.byCategory([old,fresh]).map(c=>[c.id,c.total]),[['expEq',1],['powEq',1]]);
 assert.equal(M.summarize([old,fresh]).total,2);
 assert.deepEqual(M.repeatCategories(['powEq','expEq','add','invalid']),['expEq','add']);
 assert.ok(M.makeRound(M.repeatCategories(['powEq']),'easy','quick').every(q=>q.category==='expEq'));
});
