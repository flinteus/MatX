/* MatX — pure game logic, usable in both browser and Node tests. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MatX = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const CATEGORIES = Object.freeze([
    { id: 'add', label: 'Сложение', symbol: '+', example: '42 + 17', color: 'mint' },
    { id: 'sub', label: 'Вычитание', symbol: '−', example: '85 − 29', color: 'pink' },
    { id: 'mul', label: 'Умножение', symbol: '×', example: '12 × 7', color: 'lavender' },
    { id: 'div', label: 'Деление', symbol: '÷', example: '96 ÷ 8', color: 'blue' },
    { id: 'root', label: 'Корни', symbol: '√', example: '√169', color: 'yellow' },
    { id: 'eq', label: 'Линейные уравнения', symbol: 'x', example: '3x + 5 = 20', color: 'orange' },
    { id: 'pow', label: 'Степени', symbol: 'aⁿ', example: '7³', color: 'teal' },
    { id: 'quad', label: 'Квадратные уравнения', symbol: 'x²', example: 'x² − 5x + 6 = 0', color: 'rose' },
    { id: 'log', label: 'Логарифмы', symbol: 'log', example: 'log₂ 8', color: 'lavender' },
    { id: 'nthRoot', label: 'Корни n-й степени', symbol: 'ⁿ√', example: '³√27', color: 'yellow' },
    { id: 'expEq', label: 'Показательные уравнения', symbol: 'aˣ', example: '2ˣ = 16', color: 'teal' },
  ]);
  // Keep archived power-equation results readable, without offering that type for new rounds.
  const LEGACY_POWER = Object.freeze({ id:'powEq', label:'Степенные уравнения (архив)', symbol:'xⁿ', example:'x³ = 27', color:'teal' });
  const categoryFor = id => CATEGORIES.find(c=>c.id===id) || (id===LEGACY_POWER.id?LEGACY_POWER:undefined);
  function repeatCategories(ids) {
    return [...new Set(ids.map(id=>id===LEGACY_POWER.id?'expEq':id).filter(id=>CATEGORIES.some(c=>c.id===id)))];
  }
  const LEVELS = { easy: 'Лёгкий', medium: 'Средний', hard: 'Сложный' };
  const MODES = Object.freeze({
    quick: Object.freeze({ label: 'Быстрый', perType: 1, minTasks: 5 }),
    standard: Object.freeze({ label: 'Стандартный', perType: 2, minTasks: 10 }),
    marathon: Object.freeze({ label: 'Марафон', perType: 4, minTasks: 20 }),
  });
  const SUP = {2:'²',3:'³',4:'⁴',5:'⁵'};
  const subscript = n => String(n).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]);
  const superscript = value => String(value).replace(/[0-9x+−-]/g, c => ({
    '0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','x':'ˣ','+':'⁺','−':'⁻','-':'⁻'
  })[c]);
  const signed = n => String(n).replace('-', '−');
  const makeInt = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
  function generate(category, difficulty, rng = Math.random) {
    if (!CATEGORIES.some(c => c.id === category) || !LEVELS[difficulty]) throw new Error('Invalid exercise options');
    const r = (a, b) => makeInt(rng, a, b);
    const level = ['easy', 'medium', 'hard'].indexOf(difficulty);
    let a, b, x, prompt, answer;
    switch (category) {
      case 'add':
        [a, b] = [r([1, 10, 100][level], [20, 99, 999][level]), r([1, 10, 100][level], [20, 99, 999][level])];
        prompt = a + ' + ' + b; answer = a + b; break;
      case 'sub':
        a = r([1, 10, 100][level], [30, 99, 999][level]);
        b = level === 0 ? r(1, a) : r([0, 10, 100][level], [30, 99, 999][level]);
        prompt = a + ' − ' + b; answer = a - b; break;
      case 'mul':
        a = r([2, 3, 12][level], [10, 19, 40][level]);
        b = r([2, 3, 6][level], [10, 15, 30][level]);
        prompt = a + ' × ' + b; answer = a * b; break;
      case 'div':
        b = r([2, 3, 7][level], [10, 15, 30][level]);
        x = r([2, 3, 8][level], [10, 19, 40][level]);
        prompt = (b * x) + ' ÷ ' + b; answer = x; break;
      case 'root':
        x = r([2, 8, 15][level], [10, 20, 35][level]);
        prompt = '√' + (x * x); answer = x; break;
      case 'eq':
        x = r([1, -12, -30][level], [10, 15, 30][level]);
        a = r([1, 2, 3][level], [5, 9, 15][level]);
        b = r([1, -20, -60][level], [10, 20, 60][level]);
        prompt = (a === 1 ? 'x' : a + 'x') + (b === 0 ? '' : b < 0 ? ' − ' + (-b) : ' + ' + b) + ' = ' + (a * x + b);
        answer = x; break;
      case 'pow': {
        const exp = level===0?2:level===1?r(2,3):r(3,5);
        const absBase = level===0?r(2,10):level===1?(exp===2?r(6,20):r(2,10)):
          (exp===3?r(11,25):exp===4?r(4,12):r(2,8));
        const base=level===2&&r(1,3)===1?-absBase:absBase;
        prompt=(base<0?'(−'+absBase+')':String(base))+SUP[exp];
        answer=base**exp;break;
      }
      case 'log': {
        // Construct a power of an integer base > 1, so the logarithm has an exact integer result.
        const base=r(2,[8,9,10][level]);
        const exp=r(level,[3,4,5][level]);
        prompt='log'+subscript(base)+' '+(base**exp);
        answer=exp;break;
      }
      case 'nthRoot': {
        const exp=r(3,5);
        const absRoot=r(level===0?0:2,({3:[10,12,15],4:[5,7,9],5:[4,5,6]}[exp])[level]);
        const root=level===2&&exp%2===1&&r(1,3)===1?-absRoot:absRoot;
        prompt=SUP[exp]+'√'+(root<0?'('+signed(root**exp)+')':String(root**exp));
        answer=root;break;
      }
      case 'expEq': {
        // a^(kx+b) = a^p; a > 1 ensures a unique real solution, constructed as an integer.
        const base=r(2,level===2?4:5);
        let co=1, constant=0, power;
        if(level===0) {
          x=r(0,5);
          power=x;
        } else if(level===1) {
          constant=r(1,3)*(r(0,1)===0?-1:1);
          power=r(1,6);
          x=power-constant;
        } else {
          co=r(2,3);
          x=r(1,Math.min(4,Math.floor(11/co)));
          constant=r(Math.max(-3,1-co*x),Math.min(3,8-co*x));
          power=co*x+constant;
        }
        const exponent=(co===1?'':String(co))+'x'+(constant===0?'':constant>0?'+'+constant:String(constant));
        prompt=base+superscript(exponent)+' = '+base**power;
        answer=x;break;
      }
      case 'quad': {
        // Construct a monic polynomial from two different integer roots.
        const lower=[1,-10,-20][level],upper=[8,10,20][level];
        const first=r(lower,upper);
        let second=r(lower,upper-1);
        if(second>=first)second++;
        const p=-(first+second), q=first*second;
        const term=(n,variable='')=>n===0?'':(n<0?' − ':' + ')+(variable&&Math.abs(n)===1?'':Math.abs(n))+variable;
        prompt='x²'+term(p,'x')+term(q)+' = 0';
        answer=[first,second].sort((a,b)=>a-b);break;
      }
    }
    return { category, prompt, answer };
  }
  function shuffle(items, rng) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = makeInt(rng, 0, i);
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
  function selectedTypes(ids) {
    if(!Array.isArray(ids))throw new Error('Invalid category selection');
    const picked=[...new Set(ids)];
    if(!picked.every(id=>CATEGORIES.some(c=>c.id===id)))throw new Error('Invalid category selection');
    return picked;
  }
  function roundSize(ids,mode) {
    if(!Object.hasOwn(MODES,mode))throw new Error('Invalid mode');
    const size=selectedTypes(ids).length;
    return size?Math.max(MODES[mode].minTasks,size*MODES[mode].perType):0;
  }
  function taskCountLabel(count) {
    const tail=count%100, last=count%10;
    return count+' '+(tail>=11&&tail<=14?'заданий':last===1?'задание':last>=2&&last<=4?'задания':'заданий');
  }
  function makeRound(ids, difficulty, mode, rng = Math.random) {
    const picked=selectedTypes(ids);
    if(!picked.length||!Object.hasOwn(LEVELS,difficulty)||!Object.hasOwn(MODES,mode))
      throw new Error('Invalid round options');
    const total=roundSize(picked,mode);
    const base=Math.floor(total/picked.length), extra=total%picked.length;
    const questions=[];
    // Spread the minimum as evenly as possible. Randomize which types get the extra task.
    shuffle(picked,rng).forEach((id,index)=>{
      const count=base+(index<extra?1:0);
      const seen=new Set();
      for(let i=0;i<count;i++){
        let q=generate(id,difficulty,rng);
        for(let j=0;j<20&&seen.has(q.prompt);j++)q=generate(id,difficulty,rng);
        seen.add(q.prompt);questions.push(q);
      }
    });
    return shuffle(questions,rng);
  }
  // Old sessions from versions with 6/12/24 fixed totals may lack a mode key.
  function modeForCount(count) {
    return ({6:'quick',12:'standard',24:'marathon'})[count]||'quick';
  }
  function editAnswer(previous, key) {
    if (key === 'delete') return previous.slice(0, -1);
    if (key === '-') return previous.startsWith('-') ? previous.slice(1) : '-' + previous;
    if (!/^[0-9]$/.test(key) || previous.replace('-', '').length >= 7) return previous;
    if (previous === '0') return key;
    if (previous === '-0') return '-' + key;
    return previous + key;
  }
  function isAnswer(value) { return typeof value==='string' && /^-?\d{1,7}$/.test(value); }
  function needsPair(question) { return question?.category==='quad'; }
  function emptyAnswer(question) { return needsPair(question)?['','']:''; }
  function editQuestionAnswer(question,value,key,active=0) {
    if(!needsPair(question))return editAnswer(value,key);
    if(active!==0&&active!==1)return value;
    return value.map((v,i)=>i===active?editAnswer(v,key):v);
  }
  function isCompleteAnswer(question,value) {
    return needsPair(question)?Array.isArray(value)&&value.length===2&&value.every(isAnswer):isAnswer(value);
  }
  // The submit button advances to the other field only if the active root is filled.
  function answerAction(question,value,active=0) {
    if(isCompleteAnswer(question,value))return {type:'submit'};
    if(needsPair(question)&&isAnswer(value?.[active])&&!isAnswer(value?.[1-active])) return {type:'next',index:1-active};
    return {type:'disabled'};
  }
  function isStoredAnswer(category,value) {
    return category==='quad'?Array.isArray(value)&&value.length===2&&value.every(Number.isSafeInteger):Number.isSafeInteger(value);
  }
  function validStoredAttempt(a) {
    return !!a && !!categoryFor(a.category) && typeof a.prompt==='string' &&
      isStoredAnswer(a.category,a.answer) && typeof a.correct==='boolean' &&
      Number.isFinite(a.durationMs)&&a.durationMs>=0&&(a.given===null||isStoredAnswer(a.category,a.given));
  }
  function formatAnswer(value) {
    if(value===null)return '—';
    const number=v=>String(v).replace('-', '−');
    return Array.isArray(value)?value.map(number).join('; '):number(value);
  }
  function attempt(question, value, durationMs) {
    const given = value===null||!isCompleteAnswer(question,value)?null:
      needsPair(question)?value.map(Number):Number(value);
    const correct=given!==null&&(needsPair(question)?
      given.slice().sort((a,b)=>a-b).every((v,i)=>v===question.answer.slice().sort((a,b)=>a-b)[i]):given===question.answer);
    return { ...question, given, correct, durationMs: Math.max(0, Math.round(durationMs)) };
  }
  function summarize(attempts) {
    const total = attempts.length;
    const correct = attempts.filter(q => q.correct).length;
    const timeMs = attempts.reduce((a, q) => a + q.durationMs, 0);
    return { total, correct, wrong: total - correct, timeMs,
      accuracy: total ? Math.round(correct / total * 100) : 0,
      averageMs: total ? timeMs / total : 0 };
  }
  // Local calendar days, represented by timezone-independent integers for plotting.
  function calendarDay(value) {
    if (value === null || value === undefined || value === '') return NaN;
    const d = value instanceof Date ? value : new Date(value);
    if (!Number.isFinite(d.getTime())) return NaN;
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  }
  function dailyProgress(history, period = 7, today = new Date(), difficulty = 'all') {
    if (![7,30,'all'].includes(period)) throw new Error('Invalid period');
    const end = calendarDay(today);
    if (!Number.isFinite(end)) throw new Error('Invalid date');
    const rangeStart = period === 'all' ? -Infinity : end - period + 1;
    const grouped = new Map();
    for (const session of history) {
      if (!session || (difficulty !== 'all' && session.settings?.difficulty !== difficulty)) continue;
      const day = calendarDay(session.date);
      if (!Number.isFinite(day) || day < rangeStart || day > end || !Array.isArray(session.attempts) || !session.attempts.length) continue;
      const summary = summarize(session.attempts);
      const item = grouped.get(day) || { day, sessions:0, total:0, correct:0, timeMs:0 };
      item.sessions++;
      item.total += summary.total;
      item.correct += summary.correct;
      item.timeMs += summary.timeMs;
      grouped.set(day,item);
    }
    const days = [...grouped.values()].sort((a,b)=>a.day-b.day).map(d=>({
      ...d, averageMs: d.timeMs/d.total, accuracy: Math.round(d.correct/d.total*100)
    }));
    return {start: period === 'all' ? (days[0]?.day ?? end) : rangeStart, end, days};
  }
  function progressChange(days) {
    if (days.length < 2) return null;
    const first = days[0], last = days[days.length-1];
    return { speedMs: last.averageMs-first.averageMs, accuracyPoints: last.accuracy-first.accuracy };
  }
  function byCategory(attempts) {
    return [...CATEGORIES,LEGACY_POWER].map(c => ({ ...c, ...summarize(attempts.filter(q => q.category === c.id)) })).filter(c => c.total);
  }
  function formatTime(ms) {
    const sec = Math.floor(ms / 1000);
    const m = Math.floor(sec / 60), s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }
  function formatSeconds(ms) { return (ms / 1000).toFixed(1).replace('.', ',') + ' с'; }
  return { CATEGORIES, categoryFor, repeatCategories, LEVELS, MODES, roundSize, taskCountLabel, modeForCount, generate, makeRound, editAnswer, isAnswer, needsPair, emptyAnswer, editQuestionAnswer, isCompleteAnswer, answerAction, validStoredAttempt, formatAnswer, attempt, summarize, dailyProgress, calendarDay, progressChange, byCategory, formatTime, formatSeconds };
});
