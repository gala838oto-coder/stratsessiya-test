
'use strict';
/* ═══════════ КАРТА СЕССИИ: отделы + карта ограничений + миграция + риски ═══════════
   Работает только когда в файл встроены данные сессии (window.SESSION_DATA).
   В опубликованной версии данных нет — экран скрыт. */
let sessDeptSel=0, sessConSel=0;
function typeTag(t){
  const s=(t||'').toLowerCase();
  if(s.indexOf('правил')>-1)return'<span class="tag" style="color:var(--cyan);border-color:#22d3ee55;background:#22d3ee12">ПРАВИЛА</span>';
  if(s.indexOf('мощност')>-1)return'<span class="tag t-watch">МОЩНОСТЬ</span>';
  if(s.indexOf('рынок')>-1)return'<span class="tag t-ok">РЫНОК</span>';
  return'<span class="tag" style="color:var(--dim);border-color:var(--line)">'+esc(t||'—')+'</span>';
}
function scoreTag(sc){
  if(!sc)return'';
  const n=parseFloat(String(sc).replace(',','.'));
  if(isNaN(n))return'';
  const cls=n<=4?'t-crit':n<7?'t-watch':'t-ok';
  return'<span class="tag '+cls+'">ПЕРИОД '+esc(sc)+'</span>';
}
function mentBar(m){
  const n=parseInt(String(m||'').replace(/[^0-9].*$/,''))||0;
  const t=parseInt(String(m||'').replace(/^.*из\s*/,''))||10;
  return'<span class="minichip">УПОМИНАНИЯ '+n+'/'+t+'</span><span class="bar" style="width:90px;display:inline-block;vertical-align:middle"><i style="width:'+Math.round(n/t*100)+'%;background:var(--cyan)"></i></span>';
}
function renderSess(){
  const host=document.getElementById('sess-body');
  const S=window.SESSION_DATA;
  if(!S){host.innerHTML='<div class="panel"><p class="note">Экран сессии появится, когда в файл встроены данные сессии. '+
    'В опубликованной версии его нет — это нормально.</p></div>';return;}
  document.getElementById('sess-sub').textContent=S.meta.company+' · '+S.meta.session+' · '+S.meta.forms;

  let h='';
  /* ── ОТДЕЛЫ ── */
  h+='<div class="panel"><p class="minihead" style="margin-bottom:10px">Отделы · клик по карточке — форма отдела: метрики, проблемы, инициативы</p><div class="sgrid">';
  S.depts.forEach((d,i)=>{
    h+='<div class="scard'+(sessDeptSel===i?' sel':'')+'" data-d="'+i+'">'+
      '<div class="lc-top"><div><div class="lc-name">'+esc(d.name)+'</div>'+
      '<div class="lc-cur">'+(d.curator?'куратор: '+esc(d.curator):'куратор не указан')+'</div></div>'+
      scoreTag(d.score)+'</div>'+
      (d.gap?'<div class="sgap">'+esc(d.gap)+'</div>':'')+
      (d.problem?'<div class="sprob">'+esc(d.problem)+'</div>':'')+
      '<div class="sfoot"><span class="minichip">метрик '+d.metrics.length+'</span>'+
      '<span class="minichip">проблем '+d.problems.length+'</span>'+
      '<span class="minichip">инициатив '+d.growth.length+'</span></div></div>';
  });
  h+='</div><div id="sess-dept"></div></div>';

  /* ── КАРТА ОГРАНИЧЕНИЙ ── */
  h+='<div class="panel"><p class="minihead" style="margin-bottom:10px">Карта ограничений · гипотезы модератора до собрания · клик — разбор по шагам ТОС</p>';
  S.constraints.forEach((c,i)=>{
    const short=c.title.split(':')[0].split(' — ')[0];
    const stCls=/ПОДТВЕРЖД/i.test(c.status)?'t-ok':/гипотез/i.test(c.status)?'t-watch':'';
    h+='<div class="concard'+(sessConSel===i?' sel':'')+'" data-c="'+i+'">'+
      '<div class="connum">'+String(c.n).padStart(2,'0')+'</div><div style="flex:1">'+
      '<div class="contitle">'+esc(short)+'</div>'+
      '<div class="conmeta">'+typeTag(c.type)+
      '<span class="minichip">'+esc(c.direction)+'</span>'+mentBar(c.mentions)+
      (c.sources?'<span class="minichip">'+esc(c.sources)+'</span>':'')+
      (stCls?'<span class="tag '+stCls+'">'+(/ПОДТВЕРЖД/i.test(c.status)?'ПОДТВЕРЖДЕНО':'ГИПОТЕЗА')+'</span>':'')+
      '</div></div></div>';
  });
  h+='<div id="sess-con"></div></div>';

  /* ── МИГРАЦИЯ ── */
  if(S.migration)h+='<div class="panel"><p class="minihead" style="margin-bottom:8px">Миграция ограничения · гипотеза модератора</p>'+
    '<div class="textitem" style="border-left-color:var(--amber)">'+esc(S.migration)+'</div></div>';

  /* ── РИСКИ СЕССИИ ── */
  if(S.risks&&S.risks.length)h+='<div class="panel"><p class="minihead" style="margin-bottom:8px">Риски сессии · только для модератора, не выносить на общую стену</p>'+
    S.risks.map((r,i)=>'<div class="riskcard"><b>'+(i+1)+'. '+esc(r.risk)+'</b>'+
      (r.prob?'<br>Вероятность / следствие: '+esc(r.prob):'')+
      (r.measure?'<br>Мера модератора: '+esc(r.measure):'')+'</div>').join('')+'</div>';

  host.innerHTML=h;

  host.querySelectorAll('.scard').forEach(c=>{c.onclick=()=>{sessDeptSel=+c.dataset.d;
    host.querySelectorAll('.scard').forEach(x=>x.classList.toggle('sel',+x.dataset.d===sessDeptSel));
    renderSessDept();};});
  host.querySelectorAll('.concard').forEach(c=>{c.onclick=()=>{sessConSel=+c.dataset.c;
    host.querySelectorAll('.concard').forEach(x=>x.classList.toggle('sel',+x.dataset.c===sessConSel));
    renderSessCon();};});
  renderSessDept();renderSessCon();
}
function renderSessDept(){
  const box=document.getElementById('sess-dept');
  const d=(window.SESSION_DATA.depts||[])[sessDeptSel];
  if(!d){box.innerHTML='';return;}
  let h='<div class="panel" style="margin-top:12px;border-color:#22d3ee44"><div class="dhead"><h2>'+esc(d.name)+'</h2>'+
    '<span class="dmeta">'+esc(d.curator||'')+(d.score?' · период '+esc(d.score):'')+'</span></div>';
  if(d.gap)h+='<div class="kv"><b>Ключевой разрыв:</b> '+esc(d.gap)+'</div>';
  if(d.problem)h+='<div class="kv"><b>Главная проблема:</b> '+esc(d.problem)+'</div>';
  if(d.initiative)h+='<div class="kv"><b>Топ-инициатива:</b> '+esc(d.initiative)+'</div>';
  if(d.hypothesis)h+='<div class="kv"><b>Гипотеза ограничения (их блок 6):</b> '+esc(d.hypothesis)+'</div>';
  if(d.ext&&d.ext.length){
    h+='<h3 class="sub">Внешний контур: рынок, клиенты, продукт</h3>';
    d.ext.forEach(e=>{h+='<div class="textitem"><b>'+esc(e.facts||'')+'</b>'+(e.risk?'<br>Риск / возможность: '+esc(e.risk):'')+'</div>';});
  }
  if(d.metrics&&d.metrics.length){
    h+='<h3 class="sub">Метрики: план — факт — разрыв</h3><table class="mtable"><tr><th>Метрика</th><th>План</th><th>Факт</th><th>%</th><th>Гипотеза разрыва / вопрос на СС</th></tr>';
    d.metrics.forEach(m=>{
      const pct=(m.plan>0&&m.fact!=null)?Math.round(m.fact/m.plan*100):null;
      h+='<tr><td>'+esc(m.name)+(m.trend?'<br><span class="faint">'+esc(m.trend)+'</span>':'')+'</td>'+
        '<td>'+(m.plan==null?'—':esc(m.plan))+'</td><td>'+(m.fact==null?'—':esc(m.fact))+'</td>'+
        '<td style="color:'+(pct==null?'var(--faint)':(m.dir==='меньше = лучше'?(pct>105?'var(--red)':pct>100?'var(--amber)':'var(--mint)')):(pct<90?'var(--red)':pct<100?'var(--amber)':'var(--mint)')))+'">'+(pct==null?'—':pct+'%')+'</td>'+
        '<td>'+esc(m.hypothesis||'')+(m.question?'<br><span style="color:var(--cyan)">→ '+esc(m.question)+'</span>':'')+'</td></tr>';
    });
    h+='</table>';
  }
  if(d.problems&&d.problems.length){
    h+='<h3 class="sub">Проблемы и варианты решений</h3>';
    d.problems.forEach((p,i)=>{
      h+='<div class="textitem'+(i===0?' warn':'')+'"><b>'+(i+1)+'. '+esc(p.desc)+'</b>'+
        (p.level?' <span class="minichip">'+esc(p.level)+'</span>':'')+
        (p.causes?'<br>Причины (версия отдела): '+esc(p.causes):'')+
        (p.adjacent?'<br>Смежные причины: '+esc(p.adjacent):'')+
        (p.sol1?'<br><span style="color:var(--mint)">Быстро (до 2 нед):</span> '+esc(p.sol1):'')+
        (p.sol2?'<br><span style="color:var(--cyan)">Системно (3–6 мес):</span> '+esc(p.sol2):'')+
        (p.compare?'<br>Сравнение: '+esc(p.compare):'')+'</div>';
    });
  }
  if(d.growth&&d.growth.length){
    h+='<h3 class="sub">Инициативы на следующий период</h3>';
    d.growth.forEach(g=>{h+='<div class="textitem warn"><b>'+esc(g.initiative)+'</b>'+
      (g.effect?'<br>Эффект: '+esc(g.effect):'')+
      (g.decision?'<br><span style="color:var(--cyan)">Решение на СС: '+esc(g.decision)+'</span>':'')+
      (g.resources?'<br>Ресурсы и риски: '+esc(g.resources):'')+
      (g.barriers?'<br>Барьеры: '+esc(g.barriers):'')+'</div>';});
  }
  if(d.cross&&d.cross.length){
    h+='<h3 class="sub">Кросс-контур и правила-ограничения</h3>';
    d.cross.forEach(c=>{if(c.answer)h+='<div class="textitem">'+esc(c.answer)+'</div>';});
  }
  h+='</div>';
  box.innerHTML=h;
  box.scrollIntoView({behavior:'smooth',block:'start'});
}
function renderSessCon(){
  const box=document.getElementById('sess-con');
  const c=(window.SESSION_DATA.constraints||[])[sessConSel];
  if(!c){box.innerHTML='';return;}
  let h='<div class="panel" style="margin-top:12px;border-color:#22d3ee44"><div class="dhead"><h2>'+
    String(c.n).padStart(2,'0')+' · '+esc(c.title.split(':')[0])+'</h2><span class="dmeta">'+esc(c.type)+'</span></div>';
  h+='<div class="kv" style="font-size:12.5px;color:var(--ink)">'+esc(c.title)+'</div>';
  h+='<div class="conmeta" style="margin-bottom:10px"><span class="minichip">'+esc(c.direction)+'</span>'+mentBar(c.mentions)+
    (c.sources?'<span class="minichip">источники: '+esc(c.sources)+'</span>':'')+'</div>';
  if(c.status)h+='<div class="textitem" style="border-left-color:var(--amber)"><b>Статус:</b> '+esc(c.status)+'</div>';
  if(c.toc){
    h+='<h3 class="sub">Разбор по 5 шагам ТОС</h3>';
    const steps=[['Б','Найти'],['В','Эксплуатировать'],['Г','Подчинить'],['Д','Расширить'],['А','Не дать инерции вернуться']];
    steps.forEach(s=>{if(c.toc[s[0]])h+='<div class="tocstep"><div class="tl">ШАГ '+s[0]+' · '+s[1].toUpperCase()+'</div><div class="tx">'+esc(c.toc[s[0]])+'</div></div>';});
  }
  h+='</div>';
  box.innerHTML=h;
  box.scrollIntoView({behavior:'smooth',block:'start'});
}
/* первый рендер — после загрузки всех сценариев (renderSess определён выше) */
router();
