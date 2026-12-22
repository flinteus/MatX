(function () {
  'use strict';
  const M = window.MatX, Charts = window.MatXChart, Themes = window.MatXThemes;
  const app = document.getElementById('app'), nav = document.getElementById('nav');
  const C = M.CATEGORIES, storageKey = 'matx.history.v1';
  const state = { selected: C.map(c => c.id), difficulty: 'medium', mode: 'quick',
    screen: 'home', history: [], storageError: false, round: null, savedResult: null, fromHistory: false, review: 'mistakes', progressPeriod: 7, progressLevel: 'all', progressDay: null, theme: Themes.normalize(document.documentElement.dataset.theme), themeSaveFailed: !Themes.storageFor(window) };
  let progressSeries = null;
  const now = () => performance.now();
  const cat = id => C.find(c => c.id === id);
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  function getHistory() {
    try {
      const raw = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return Array.isArray(raw) ? raw.filter(r => r && typeof r.id === 'string' && Array.isArray(r.attempts) &&
        r.attempts.length > 0 && r.attempts.every(M.validStoredAttempt)) : [];
    } catch { state.storageError = true; return []; }
  }
  state.history = getHistory();
  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(state.history)); }
    catch { state.storageError = true; }
  }
  function page(screen, markup, game = false, navPage = screen) {
    state.screen = screen;
    app.classList.toggle('game-main', game);
    nav.hidden = game;
    nav.querySelectorAll('.nav-item').forEach(el => {
      const active = el.dataset.action === navPage;
      el.classList.toggle('active', active);
      if (active) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
    });
    app.innerHTML = markup;
    window.scrollTo(0, 0);
  }
  function warning() { return state.storageError ? '<p class="warning">Хранилище недоступно: результаты могут быть потеряны после перезапуска.</p>' : ''; }
  function head(tag) { return '<header class="page-head"><div class="brand"><span class="brand-mark" aria-hidden="true">×</span>MatX</div><span class="head-tag">' + tag + '</span></header>'; }
  function icon(c) { return '<span class="category-icon ' + c.color + '" aria-hidden="true">' + c.symbol + '</span>'; }
  function stat(label, value, note = '') {
    return '<div class="stat"><small>' + label + '</small><strong>' + value + '</strong>' + (note ? '<small>' + note + '</small>' : '') + '</div>';
  }
  function home() {
    page('home', head('Устный счёт') +
      '<section class="welcome"><h1>Тренируй<br><span class="accent">скорость мысли.</span></h1><p class="muted">Выбери задания и решай их на время.</p></section>' +
      '<section><div class="section-head"><h2>Типы заданий</h2><button class="text-button" data-action="toggle-all" id="toggle-all">Снять выбор</button></div>' +
      '<div class="category-grid">' + C.map(c => '<button class="category" aria-pressed="false" data-action="toggle-category" data-id="' + c.id + '">' + icon(c) +
        '<span class="category-copy"><span class="category-name">' + c.label + '</span><span class="category-example">' + c.example + '</span></span><span class="check" aria-hidden="true">✓</span></button>').join('') + '</div></section>' +
      '<section class="section"><div class="section-head"><h2>Сложность</h2></div><div class="segments" role="group" aria-label="Сложность">' +
      Object.entries(M.LEVELS).map(([v, label]) => '<button class="seg" data-action="level" data-id="' + v + '" aria-pressed="false">' + label + '</button>').join('') +
      '</div></section><section class="section"><div class="section-head"><h2>Режим тренировки</h2></div><div class="segments mode-segments" role="group" aria-label="Режим тренировки">' +
      Object.entries(M.MODES).map(([v, mode]) => '<button class="seg mode-seg" data-action="mode" data-id="' + v + '" aria-pressed="false"><span>' + mode.label + '</span><small>' + M.taskCountLabel(M.roundSize(state.selected,v)) + '</small></button>').join('') +
      '</div></section><section class="launch"><button class="primary" data-action="start" id="start">Начать тренировку <span aria-hidden="true">→</span></button><p class="muted" id="round-size"></p></section>' + warning());
    syncHome();
  }
  function syncHome() {
    app.querySelectorAll('[data-action="toggle-category"],[data-action="level"],[data-action="mode"]').forEach(btn => {
      const { action, id } = btn.dataset;
      const active = action === 'toggle-category' ? state.selected.includes(id) : action === 'level' ? state.difficulty === id : state.mode === id;
      btn.classList.toggle('selected', active); btn.setAttribute('aria-pressed', String(active));
      if(action==='mode')btn.querySelector('small').textContent=M.taskCountLabel(M.roundSize(state.selected,id));
    });
    document.getElementById('toggle-all').textContent = state.selected.length === C.length ? 'Снять выбор' : 'Выбрать все';
    document.getElementById('round-size').textContent = state.selected.length ? 'Всего заданий: ' + M.roundSize(state.selected,state.mode) + ' · минимум ' + M.MODES[state.mode].minTasks + (state.selected.length > 1 ? ' · в случайном порядке' : '') : 'Выбери хотя бы один тип';
    document.getElementById('start').disabled = !state.selected.length;
  }
  function newRound() {
    if (!state.selected.length) return;
    state.round = {
      questions: M.makeRound(state.selected, state.difficulty, state.mode), index: 0, attempts: [],
      input: null, activeRoot: 0, started: null, elapsedBeforeStart: 0, paused: false, feedback: null,
      settings: { categories: [...state.selected], difficulty: state.difficulty, mode: state.mode, count: M.roundSize(state.selected,state.mode) }
    };
    state.round.input=M.emptyAnswer(state.round.questions[0]);
    game();
    state.round.started = now();
  }
  function elapsedQuestion() {
    const r = state.round;
    if (!r) return 0;
    return r.elapsedBeforeStart + (r.started === null ? 0 : now() - r.started);
  }
  function elapsedRound() {
    return state.round ? M.summarize(state.round.attempts).timeMs + elapsedQuestion() : 0;
  }
  function game() {
    const r = state.round;
    page('game', '<div class="game">' +
      '<div class="game-top"><button class="iconbtn" data-action="pause" aria-label="Пауза">Ⅱ</button><div class="timer" id="timer" aria-label="Время">00:00</div><button class="iconbtn" data-action="pause" aria-label="Выйти или поставить на паузу">×</button></div>' +
      '<div class="game-label"><span id="counter"></span><span id="correct-counter" class="accent"></span></div><div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="' + r.questions.length + '" aria-valuenow="0" aria-label="Выполнено"><span id="round-progress"></span></div>' +
      '<section class="problem"><span class="category-pill" id="question-type"></span><h1 class="equation" id="question"></h1><div id="answer" class="answer empty" role="status" aria-label="Твой ответ">?</div><div class="root-answers" id="root-answers" role="group" aria-label="Два корня уравнения" hidden><button class="root-answer" data-action="root-slot" data-id="0" aria-label="Первый корень" aria-pressed="false"><span>x₁</span><strong id="root-value-0">?</strong></button><button class="root-answer" data-action="root-slot" data-id="1" aria-label="Второй корень" aria-pressed="false"><span>x₂</span><strong id="root-value-1">?</strong></button></div><p class="feedback" id="feedback" role="status">&nbsp;</p></section>' +
      '<div class="keypad" role="group" aria-label="Цифровая клавиатура">' + ['1','2','3','4','5','6','7','8','9','-','0','delete'].map(k => '<button class="key ' + (k === '-' || k === 'delete' ? 'special' : '') + '" data-action="key" data-id="' + k + '"' +
        (k === 'delete' ? ' aria-label="Удалить цифру"' : k === '-' ? ' aria-label="Поменять знак"' : '') + '>' + (k === 'delete' ? '⌫' : k === '-' ? '−' : k) + '</button>').join('') + '</div>' +
      '<div class="game-actions"><button class="secondary" data-action="skip">Пропустить</button><button class="primary" data-action="submit" id="submit" disabled>Ответить <span aria-hidden="true">→</span></button></div></div>', true);
    renderQuestion();
  }
  function renderQuestion() {
    const r = state.round, q = r.questions[r.index];
    document.getElementById('question').textContent = q.prompt;
    document.getElementById('question').classList.toggle('quadratic', M.needsPair(q));
    document.getElementById('question').classList.toggle('power-equation', q.category==='powEq');
    document.getElementById('question-type').textContent = cat(q.category).label;
    document.getElementById('counter').textContent = (r.index + 1) + ' / ' + r.questions.length;
    document.getElementById('correct-counter').textContent = M.summarize(r.attempts).correct + ' верно';
    document.getElementById('round-progress').style.width = (r.index / r.questions.length * 100) + '%';
    document.querySelector('.progress').setAttribute('aria-valuenow', r.index);
    const feedback = document.getElementById('feedback');
    feedback.textContent = r.feedback ? r.feedback.text : ' ';
    feedback.className = 'feedback' + (r.feedback ? ' ' + r.feedback.type : '');
    showAnswer();
  }
  function currentQuestion() {
    return state.round?.questions[state.round.index];
  }
  function showAnswer() {
    const r=state.round,q=currentQuestion(),pair=M.needsPair(q);
    const el=document.getElementById('answer'),root=document.getElementById('root-answers');
    el.hidden=pair;root.hidden=!pair;
    if(pair){
      root.querySelectorAll('.root-answer').forEach((btn,i)=>{
        const active=i===r.activeRoot;
        btn.classList.toggle('active',active);
        btn.setAttribute('aria-pressed',String(active));
        document.getElementById('root-value-'+i).textContent=r.input[i]?r.input[i].replace('-', '−'):'?';
      });
    }else{
      el.textContent=r.input?r.input.replace('-', '−'):'?';
      el.classList.toggle('empty',!r.input);
    }
    const action=M.answerAction(q,r.input,r.activeRoot),submit=document.getElementById('submit');
    submit.disabled=action.type==='disabled';
    submit.innerHTML=(action.type==='next'?(action.index===1?'Второй корень':'Первый корень'):'Ответить')+' <span aria-hidden="true">→</span>';
  }
  function inputKey(key) {
    const r=state.round;
    if(!r||r.paused)return;
    r.input=M.editQuestionAnswer(currentQuestion(),r.input,key,r.activeRoot);
    showAnswer();
  }
  function changeRoot(index) {
    if(!state.round||state.round.paused||!M.needsPair(currentQuestion())||![0,1].includes(index))return;
    state.round.activeRoot=index;showAnswer();
  }
  function answer(skip = false) {
    const r=state.round;
    if(!r||r.paused)return;
    const q=currentQuestion();
    if(!skip){
      const action=M.answerAction(q,r.input,r.activeRoot);
      if(action.type==='next'){changeRoot(action.index);return;}
      if(action.type!=='submit')return;
    }
    const a=M.attempt(q,skip?null:r.input,elapsedQuestion());
    r.attempts.push(a);
    r.index++;
    if(r.index===r.questions.length){finish();return;}
    r.feedback={type:a.correct?'right':'wrong',text:a.correct?'✓ Верно!':'Правильный ответ: '+M.formatAnswer(a.answer)};
    r.input=M.emptyAnswer(r.questions[r.index]);r.activeRoot=0;r.elapsedBeforeStart=0;r.started=now();
    renderQuestion();
  }
  function pause() {
    const r = state.round;
    if (!r || state.screen !== 'game' || r.paused) return;
    r.elapsedBeforeStart = elapsedQuestion(); r.started = null; r.paused = true;
    const layer = document.createElement('div');
    layer.className = 'pause-layer'; layer.id = 'pause-layer';
    layer.setAttribute('role','dialog'); layer.setAttribute('aria-modal','true'); layer.setAttribute('aria-label','Пауза');
    layer.innerHTML = '<div class="pause-panel"><h1>Пауза</h1><p class="muted">Таймер остановлен. Продолжай, когда будешь готов.</p><button class="primary" data-action="resume">Продолжить</button><button class="secondary danger-btn" data-action="quit">Выйти без сохранения</button></div>';
    app.appendChild(layer);
    layer.querySelector('button').focus();
  }
  function resume() {
    const r = state.round;
    if (!r || !r.paused || document.hidden) return;
    r.paused = false; r.started = now();
    document.getElementById('pause-layer')?.remove();
  }
  function finish() {
    const r = state.round;
    const result = { id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),
      date: new Date().toISOString(), settings: r.settings, attempts: r.attempts };
    state.history.unshift(result); save(); state.round = null;
    resultPage(result, false);
  }
  function categoryStats(attempts) {
    return '<div class="stack">' + M.byCategory(attempts).map(c => '<div class="category-row">' +
      icon(c) + '<div><strong>' + c.label + '</strong><div class="progress smallprogress"><span style="width:' + c.accuracy + '%"></span></div></div>' +
      '<em>' + c.correct + '/' + c.total + ' · ' + c.accuracy + '%<small>' + M.formatSeconds(c.averageMs) + ' / задание</small></em></div>').join('') + '</div>';
  }
  function renderReview() {
    const target = document.getElementById('review-list');
    const attempts = state.savedResult.attempts;
    const filtered = attempts.map((a,i)=>({a,i})).filter(({a})=>state.review === 'all' || !a.correct);
    target.innerHTML = filtered.length ? filtered.map(({a,i}) => '<div class="review-row"><span class="status ' + (a.correct ? '' : 'wrong') + '">' + (a.correct ? '✓' : '×') + '</span><div>' +
      '<strong>' + (i+1) + '. ' + esc(a.prompt) + '</strong><p class="muted">' + (a.given === null ? 'Пропущено' : 'Твой ответ: ' + M.formatAnswer(a.given)) + (a.correct ? '' : ' · Верно: ' + M.formatAnswer(a.answer)) + '</p></div><div class="time">' + M.formatSeconds(a.durationMs) + '</div></div>').join('') :
      '<div class="empty-card"><h3>Без ошибок!</h3><p class="muted">Все примеры решены правильно.</p></div>';
    document.querySelectorAll('[data-action="review"]').forEach(b=>{ const active=b.dataset.id===state.review; b.classList.toggle('selected',active); b.setAttribute('aria-pressed',String(active)); });
  }
  function resultPage(result, fromHistory) {
    state.savedResult = result; state.fromHistory = fromHistory; state.review = 'mistakes';
    const s = M.summarize(result.attempts);
    const title = fromHistory ? 'Результат тренировки' : 'Тренировка окончена!';
    page('result', '<header class="page-head"><button class="linkback" data-action="' + (fromHistory?'history':'home') + '">← ' + (fromHistory?'История':'Главная') + '</button><span class="head-tag">' + esc([M.LEVELS[result.settings?.difficulty], M.MODES[result.settings?.mode]?.label].filter(Boolean).join(' · ') || 'Тренировка') + '</span></header>' +
      '<section class="result-hero"><h2>' + title + '</h2><strong>' + s.accuracy + '%</strong><p>Точность · ' + s.correct + ' из ' + s.total + ' правильно</p></section>' +
      '<div class="stats-grid">' + stat('Общее время', M.formatTime(s.timeMs), M.formatSeconds(s.timeMs)) + stat('Средний ответ', M.formatSeconds(s.averageMs), 'с учётом всех заданий') +
      stat('Правильно', s.correct, 'из ' + s.total) + stat('Неверно / пропуск', s.wrong) + '</div>' + warning() +
      '<div class="result-actions"><button class="primary" data-action="repeat">Повторить тренировку <span aria-hidden="true">→</span></button><button class="secondary" data-action="history">Вся статистика</button></div>' +
      '<section class="section"><div class="section-head"><h2>По типам заданий</h2></div>' + categoryStats(result.attempts) + '</section>' +
      '<section class="section"><div class="section-head"><h2>Разбор ответов</h2></div><div class="segments" style="grid-template-columns:repeat(2,1fr);margin-bottom:10px"><button class="seg" data-action="review" data-id="mistakes">Ошибки (' + s.wrong + ')</button><button class="seg" data-action="review" data-id="all">Все (' + s.total + ')</button></div><div class="review-list" id="review-list"></div></section>', false, 'history');
    renderReview();
  }
  function dateLabel(iso) {
    try { return new Date(iso).toLocaleString('ru-RU', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' }); } catch { return ''; }
  }
  function progressSection() {
    return '<section class="section" id="daily-progress"><div class="section-head"><h2>Прогресс по дням</h2></div>' +
      '<div class="segments" role="group" aria-label="Период графиков">' +
      [[7,'7 дней'],[30,'30 дней'],['all','Всё время']].map(([id,label])=>'<button class="seg" data-action="progress-period" data-id="'+id+'" aria-pressed="false">'+label+'</button>').join('') +
      '</div><div class="chart-filter"><label for="progress-level">Сложность</label><select id="progress-level" aria-label="Сложность для графиков">' +
      '<option value="all">Все уровни</option>'+Object.entries(M.LEVELS).map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join('')+
      '</select></div><div id="progress-content"></div></section>';
  }
  function changeBadge(metric,change) {
    if (!change) return '<span class="chart-trend neutral">Нужен ещё день</span>';
    let delta, value, better;
    if(metric==='speed'){
      delta=Math.sign(change.speedMs)*Math.round(Math.abs(change.speedMs)/100)/10;
      value=Math.abs(delta).toFixed(1).replace('.',',')+' с';
      better=delta<0;
    }else{
      delta=change.accuracyPoints;value=Math.abs(delta)+' п.п.';better=delta>0;
    }
    if(delta===0)return '<span class="chart-trend neutral">Без изменений</span>';
    return '<span class="chart-trend '+(better?'improved':'declined')+'">'+(delta>0?'+':'−')+value+'</span>';
  }
  function chartCard(metric,change) {
    const speed=metric==='speed';
    return '<article class="chart-card '+metric+'"><div class="chart-heading"><div><h3>'+(speed?'Скорость':'Точность')+'</h3><span class="muted chart-note">'+(speed?'Среднее время ответа · меньше — лучше':'Процент правильных ответов')+'</span></div>'+changeBadge(metric,change)+'</div>'+
      '<div class="chart-value-line"><strong id="chart-value-'+metric+'">—</strong><span class="muted" id="chart-date-'+metric+'"></span></div>'+
      '<canvas class="daily-chart" id="chart-'+metric+'" role="img" aria-label="'+(speed?'Среднее время ответа по дням':'Точность по дням')+'"></canvas></article>';
  }
  function renderProgress() {
    const target=document.getElementById('progress-content');
    if(!target)return;
    const series=M.dailyProgress(state.history,state.progressPeriod,new Date(),state.progressLevel);
    progressSeries=series;
    app.querySelectorAll('[data-action="progress-period"]').forEach(btn=>{
      const active=btn.dataset.id===String(state.progressPeriod);
      btn.classList.toggle('selected',active);btn.setAttribute('aria-pressed',String(active));
    });
    document.getElementById('progress-level').value=state.progressLevel;
    if(!series.days.length){
      state.progressDay=null;
      target.innerHTML='<div class="empty-card chart-empty"><h3>Нет тренировок за этот период</h3><p class="muted">Выбери другой период или сложность.</p></div>';
      return;
    }
    state.progressDay=series.days.some(d=>d.day===state.progressDay)?state.progressDay:series.days[series.days.length-1].day;
    const change=M.progressChange(series.days);
    const gap=series.days.some((d,i)=>i>0&&d.day-series.days[i-1].day>1);
    target.innerHTML='<div class="chart-day-picker"><label for="progress-day">День тренировки</label><select id="progress-day" aria-label="День тренировки">'+
      series.days.map(d=>'<option value="'+d.day+'">'+Charts.fullDate(d.day)+'</option>').join('')+'</select></div>'+
      '<div class="stack">'+chartCard('speed',change)+chartCard('accuracy',change)+'</div><p class="muted chart-foot" id="chart-day-detail" aria-live="polite"></p>'+
      '<p class="muted chart-foot">Изменение: от первого до последнего дня с тренировкой в выбранном периоде.'+(gap?' Пунктир — дни без тренировок.':'')+'</p>';
    for(const metric of ['speed','accuracy']){
      document.getElementById('chart-'+metric).addEventListener('click',e=>{
        const rect=e.currentTarget.getBoundingClientRect();
        const nearest=Charts.nearestDay(series,metric,rect.width,rect.height,e.clientX-rect.left);
        if(nearest!==null){state.progressDay=nearest;updateProgressDay();}
      });
    }
    updateProgressDay();
  }
  function updateProgressDay() {
    if(state.screen!=='history'||!progressSeries?.days.length)return;
    const day=progressSeries.days.find(d=>d.day===state.progressDay);
    if(!day||!document.getElementById('progress-day'))return;
    document.getElementById('progress-day').value=String(day.day);
    document.getElementById('chart-value-speed').textContent=M.formatSeconds(day.averageMs);
    document.getElementById('chart-value-accuracy').textContent=day.accuracy+'%';
    for(const metric of ['speed','accuracy']){
      document.getElementById('chart-date-'+metric).textContent=Charts.fullDate(day.day);
      const canvas=document.getElementById('chart-'+metric);
      const rect=canvas.getBoundingClientRect();
      if(rect.width>0&&rect.height>0)Charts.draw(canvas,progressSeries,metric,day.day,rect.width,rect.height,Math.min(window.devicePixelRatio||1,3),Themes.chartColors(state.theme));
    }
    document.getElementById('chart-day-detail').textContent='За день: '+day.sessions+' трен. · '+day.total+' заданий · '+day.correct+' верно';
  }
  function history() {
    if (!state.history.length) {
      page('history', head('Статистика') + '<div class="welcome"><h1>Твой прогресс</h1><p class="muted">Скорость и точность тренировок.</p></div><div class="empty-card"><h2>Пока нет результатов</h2><p class="muted">Пройди первую тренировку, чтобы увидеть статистику.</p><button class="primary" data-action="home">К тренировке →</button></div>' + warning());
      return;
    }
    const all = state.history.flatMap(r=>r.attempts), s = M.summarize(all);
    page('history', head('Статистика') + '<div class="welcome"><h1>Твой прогресс</h1><p class="muted">Результаты за всё время.</p></div><div class="stats-grid">' +
      stat('Тренировки', state.history.length) + stat('Точность', s.accuracy + '%') + stat('Средний ответ', M.formatSeconds(s.averageMs)) + stat('Задания', s.total, s.correct + ' верно') + '</div>' + warning() + progressSection() +
      '<section class="section"><div class="section-head"><h2>По типам заданий</h2></div>' + categoryStats(all) + '</section>' +
      '<section class="section"><div class="section-head"><h2>История тренировок</h2></div><div class="stack">' +
      state.history.map((r,i) => {const t=M.summarize(r.attempts); const title=(r.settings?.categories?.length===1 && cat(r.settings.categories[0])?.label) || 'Смешанная тренировка';
        return '<button class="history-row" data-action="open-result" data-id="' + i + '"><span><strong>' + esc(title) + '</strong><p class="muted">' + esc([dateLabel(r.date), M.LEVELS[r.settings?.difficulty], M.MODES[r.settings?.mode]?.label].filter(Boolean).join(' · ')) + ' · ' + t.total + ' заданий</p></span><span class="right"><strong>' + t.accuracy + '%</strong><p class="muted">' + M.formatTime(t.timeMs) + '</p></span></button>'; }).join('') +
      '</div></section>');
    renderProgress();
  }
  function themePreview(t) {
    const p=t.palette;
    const tokens='--preview-bg:'+p.bg+';--preview-text:'+p.text+';--preview-accent:'+p.accent+';--preview-keys:'+p['surface-2']+';--preview-line:'+p.line;
    return '<div class="theme-preview" aria-hidden="true" style="'+tokens+'">'+
      '<div class="theme-preview-top"><span>MatX</span><span class="theme-preview-mark"></span></div>'+
      '<div class="theme-preview-equation">12 × 8</div><div class="theme-preview-keys"><span class="theme-preview-key">1</span><span class="theme-preview-key">2</span><span class="theme-preview-key">3</span></div>'+
      '<div class="theme-preview-action"></div></div>';
  }
  function settings() {
    page('settings',head('Настройки')+
      '<section class="welcome"><h1>Внешний вид</h1><p class="muted">Выбери тему приложения.</p></section>'+
      '<section class="theme-grid" role="group" aria-label="Цветовые темы">'+
      Object.entries(Themes.THEMES).map(([id,t])=>'<button class="theme-option" data-action="theme" data-id="'+id+'" aria-pressed="false">'+themePreview(t)+
        '<span class="theme-info"><span><span class="theme-title">'+t.label+'</span><span class="theme-note">'+t.note+'</span></span><span class="theme-check" aria-hidden="true">✓</span></span></button>').join('')+
      '</section><p id="theme-status" class="theme-status" role="status"></p>' + (window.MatXPWA?.markup || '') + '<p class="theme-status">MatX 0.8.0</p>');
    syncThemeSettings();
    window.MatXPWA?.mount();
  }
  function syncThemeSettings() {
    app.querySelectorAll('[data-action="theme"]').forEach(btn=>{
      const active=btn.dataset.id===state.theme;
      btn.classList.toggle('selected',active);btn.setAttribute('aria-pressed',String(active));
    });
    const status=document.getElementById('theme-status');
    if(!status)return;
    status.classList.toggle('error',state.themeSaveFailed);
    status.textContent=state.themeSaveFailed?'Тема включена, но хранилище недоступно. После перезапуска выбор может сброситься.':'Текущая тема: '+Themes.THEMES[state.theme].label+'. Выбор сохраняется на этом устройстве.';
  }
  function selectTheme(id) {
    state.theme=Themes.applyTheme(document,id);
    state.themeSaveFailed=!Themes.saveTheme(Themes.storageFor(window),state.theme);
    syncThemeSettings();
    if(state.screen==='history')updateProgressDay();
  }
  function repeat() {
    const s = state.savedResult.settings;
    if (!s || !Array.isArray(s.categories)) { home(); return; }
    state.selected = [...new Set(s.categories.filter(id=>cat(id)))];
    state.difficulty = M.LEVELS[s.difficulty] ? s.difficulty : 'medium';
    state.mode = Object.hasOwn(M.MODES,s.mode) ? s.mode : M.modeForCount(state.savedResult.attempts.length);
    if (state.selected.length) newRound(); else home();
  }
  document.addEventListener('click', event => {
    const btn = event.target.closest('button[data-action]');
    if (!btn || btn.disabled) return;
    const {action,id} = btn.dataset;
    if (state.screen === 'game' && state.round?.paused && !['resume','quit'].includes(action)) return;
    switch (action) {
      case 'home': home(); break;
      case 'history': history(); break;
      case 'settings': settings(); break;
      case 'theme': selectTheme(id); break;
      case 'toggle-category': state.selected = state.selected.includes(id) ? state.selected.filter(v=>v!==id) : [...state.selected,id]; syncHome(); break;
      case 'toggle-all': state.selected = state.selected.length === C.length ? [] : C.map(c=>c.id); syncHome(); break;
      case 'level': state.difficulty = id; syncHome(); break;
      case 'mode': state.mode = id; syncHome(); break;
      case 'start': newRound(); break;
      case 'key': inputKey(id); break;
      case 'root-slot': changeRoot(Number(id)); break;
      case 'submit': answer(); break;
      case 'skip': answer(true); break;
      case 'pause': pause(); break;
      case 'resume': resume(); break;
      case 'quit': state.round=null; home(); break;
      case 'repeat': repeat(); break;
      case 'progress-period': state.progressPeriod=id==='all'?'all':Number(id); state.progressDay=null; renderProgress(); break;
      case 'open-result': if (state.history[Number(id)]) resultPage(state.history[Number(id)],true); break;
      case 'review': state.review=id; renderReview(); break;
    }
  });
  document.addEventListener('change',e=>{
    if(e.target.id==='progress-level'){state.progressLevel=e.target.value;state.progressDay=null;renderProgress();}
    else if(e.target.id==='progress-day'){state.progressDay=Number(e.target.value);updateProgressDay();}
  });
  window.addEventListener('resize',()=>{if(state.screen==='history')updateProgressDay();});
  document.addEventListener('keydown', e => {
    if (state.screen !== 'game' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (state.round.paused) { if (e.key==='Escape') resume(); return; }
    if (/^[0-9]$/.test(e.key) || e.key==='-' || e.key==='Backspace') {
      e.preventDefault(); inputKey(e.key==='Backspace'?'delete':e.key);
    } else if (e.key==='Enter' && (!e.target.matches('button:focus-visible') || e.target.matches('.root-answer'))) { e.preventDefault(); answer(); }
    else if (M.needsPair(currentQuestion())&&['ArrowLeft','ArrowRight'].includes(e.key)) { e.preventDefault();changeRoot(e.key==='ArrowLeft'?0:1); }
    else if (e.key==='Escape') { e.preventDefault(); pause(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && state.screen==='game') pause(); });
  setInterval(() => {
    const label = document.getElementById('timer');
    if (label && state.round) label.textContent=M.formatTime(elapsedRound());
  }, 100);
  home();
})();
