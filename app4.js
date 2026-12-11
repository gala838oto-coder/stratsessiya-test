
/* ═══════════ ДАШБОРД ═══════════ */
function aggregate(subs){
  const perLink=LINKS.map(l=>{
    const comps=Q.map(()=>[]);
    subs.forEach(s=>{
      const blk=s.links&&s.links[l.id];
      if(!blk||blk.skipped)return;
      (blk.scores||[]).forEach((v,qi)=>{if(v!=null)comps[qi].push(eff(v,qi));});
    });
    const vals=comps.map(c=>mean(c)==null?null:mean(c)*10);
    const rated=vals.filter(v=>v!=null);
    const m=rated.length?mean(rated):null;
    const allEff=[];comps.forEach(c=>allEff.push(...c));
    const st=statusOf(m);
    return{id:l.id,name:l.name,comps,vals,mean:m,sigma:std(allEff)/10,status:st?st[0]:'—',tagCls:st?st[1]:'t-ok'};
  });
  const ranked=perLink.filter(l=>l.mean!=null).sort((a,b)=>a.mean-b.mean);
  const weak=ranked.length?ranked[0]:null;

  const hyps=subs.filter(s=>s.hyp&&(s.hyp.link||s.hyp.text)).map(s=>{
    const linkObj=LINKS.find(l=>l.id===s.hyp.link);
    return{link:linkObj?linkObj.name:'—',type:s.hyp.type||null,direction:s.hyp.direction||null,text:s.hyp.text||''};
  });
  const typeTally={};hyps.forEach(h=>{if(h.type)typeTally[h.type]=(typeTally[h.type]||0)+1;});
  const perScores=subs.map(s=>s.period&&s.period.score).filter(v=>v!=null);
  const reasons=subs.map(s=>s.period&&s.period.reasons).filter(r=>r&&r.some(x=>x));
  const retro={ach:[],mis:[],worry:[]};
  subs.forEach(s=>{
    if(!s.retro)return;
    (s.retro.achievements||[]).forEach(a=>{if(a.what)retro.ach.push(a);});
    (s.retro.mistakes||[]).forEach(m2=>{if(m2.what)retro.mis.push(m2);});
    if(s.retro.worry)retro.worry.push(s.retro.worry);
  });
  const grats=[];subs.forEach(s=>{(s.grat||[]).forEach(g=>{if(g.to)grats.push(g);});});
  const expects={best:[],fear:[]};
  subs.forEach(s=>{if(!s.expect)return;if(s.expect.best)expects.best.push(s.expect.best);if(s.expect.fear)expects.fear.push(s.expect.fear);});
  const resource=RESOURCE.map((label,ri)=>{
    const vs=subs.map(s=>s.resource?s.resource[ri]:null).filter(v=>v!=null);
    return{label,mean:vs.length?mean(vs)*10:null,n:vs.length};
  });
  const pcts=[['fun','% задач в удовольствие'],['capFact','% времени на стратегию — факт'],['capPlan','% времени на стратегию — готовы']]
    .map(([k,label])=>{const vs=subs.map(s=>s.pct?s.pct[k]:null).filter(v=>v!=null);
      return{label,mean:vs.length?vs.reduce((a,b)=>a+b,0)/vs.length:null,n:vs.length};});
  return{n:subs.length,perLink,ranked,weak,hyps,typeTally,
    perScoreMean:perScores.length?mean(perScores):null,reasons,retro,grats,expects,resource,pcts};
}

function barRow(label,val,extra){
  const c=colorOf(val);
  return '<div class="qrow" style="margin-bottom:8px">'+
    '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">'+
    '<span class="qlabel" style="margin:0">'+label+'</span>'+
    '<span class="mono" style="font-size:11px;font-weight:800;color:'+c+'">'+fmt(val,0)+'</span></div>'+
    '<div class="bar" style="margin-top:4px"><i style="width:'+(val==null?0:val.toFixed(0))+'%;background:'+c+'"></i></div>'+
    (extra||'')+'</div>';
}

/* ── Табло звеньев + детализация причин ── */
let selLinkId=null; /* звено, выбранное на табло */

function spark(vals,color){ /* мини-график профиля звена */
  const v=vals.filter(x=>x!=null);
  if(v.length<2)return '<svg viewBox="0 0 60 24" preserveAspectRatio="none"><polyline points="0,12 60,12" fill="none" stroke="'+color+'" stroke-width="2" opacity=".35"/></svg>';
  const mn=Math.min(...v),mx=Math.max(...v),rg=(mx-mn)||1;
  const pts=v.map((x,i)=>(i/(v.length-1)*60).toFixed(1)+','+(20-((x-mn)/rg)*16).toFixed(1)).join(' ');
  return '<svg viewBox="0 0 60 24" preserveAspectRatio="none"><polyline points="'+pts+'" fill="none" stroke="'+color+'" stroke-width="2" stroke-linecap="round"/></svg>';
}
function curFormFor(forms,name){
  const n=String(name).trim().toLowerCase();
  return forms.find(f=>f.dept&&String(f.dept).trim().toLowerCase()===n)||null;
}

function renderLinkDetail(a,formsCur){
  const host=document.getElementById('link-detail');
  const l=a.perLink.find(x=>x.id===selLinkId);
  if(!l||l.mean==null){host.innerHTML='';return;}
  const f=curFormFor(formsCur,l.name);
  let h='<div class="panel">'+
    '<div class="dhead"><div><div class="dname" style="font-size:16px">'+esc(l.name)+' — почему такой статус</div>'+
    '<div class="dmeta">'+(f?'куратор: '+esc(f.curator)+' · ':'форма отдела не заполнена · ')+
    'разброс мнений σ='+l.sigma.toFixed(1)+(l.sigma>=0.25?' — команда спорит':'')+'</div></div>'+
    '<span class="tag '+l.tagCls+'">'+l.status+'</span></div>';

  h+='<div class="detsec"><p class="minihead">Оценки по вопросам анкеты (0–100)</p>';
  l.vals.forEach((v,qi)=>{h+=barRow(esc(Q[qi]),v);});
  h+='</div>';

  h+='<div class="detsec"><p class="minihead">Разрывы план–факт · форма «Состояние отдела»</p>';
  if(f&&f.metrics&&f.metrics.length){
    f.metrics.forEach(m=>{
      const gap=(m.plan!=null&&m.fact!=null)?m.fact-m.plan:null;
      const pct=(m.plan>0&&m.fact!=null)?Math.round(m.fact/m.plan*100):null;
      const minBetter=m.dir==='меньше = лучше';
      const gc=gap==null||gap===0?'var(--dim)':(minBetter?gap>0:gap<0)?'var(--mint)':'var(--red)';
      const gapTxt=gap==null?'—':((gap>0?'+':'')+Math.round(gap*10)/10);
      h+='<div class="gapline"><span style="flex-basis:100%"><b>'+esc(m.name)+'</b>'+(pct!=null?' · '+pct+'% плана':'')+'</span>'+
        (gap!=null?'<span>разрыв <b style="color:'+gc+'">'+gapTxt+'</b></span>':'')+
        (m.hypothesis?'<span style="flex-basis:100%">версия отдела: '+esc(m.hypothesis)+'</span>':'')+
        (m.question?'<span style="flex-basis:100%">вопрос на СС: '+esc(m.question)+'</span>':'')+'</div>';
    });
  }else h+='<p class="note">Форма отдела не заполнена — попросите куратора заполнить страницу «ОТДЕЛ»: разрывы и версии причин появятся здесь автоматически.</p>';
  h+='</div>';

  h+='<div class="detsec" id="det-problems"><p class="minihead">Проблемы отдела и варианты решений</p>';
  if(f&&f.problems&&f.problems.length){
    f.problems.forEach(p=>{
      h+='<div class="textitem '+(p.level==='На всю систему'?'fear':'')+'"><b>'+esc(p.desc)+'</b>'+
        (p.level?' <span class="dmeta">'+esc(p.level)+'</span>':'')+
        (p.causes?'<br>Причины (версия отдела): '+esc(p.causes):'')+
        (p.adjacent?'<br>Смежные причины: '+esc(p.adjacent):'')+
        (p.sol1?'<br><b style="color:var(--mint)">1.</b> '+esc(p.sol1):'')+
        (p.sol2?'<br><b style="color:var(--cyan)">2.</b> '+esc(p.sol2):'')+
        (p.compare?'<br>Сравнение: '+esc(p.compare):'')+'</div>';
    });
  }else h+='<p class="note">Проблемы не внесены.</p>';
  h+='</div>';

  const hy=a.hyps.filter(x=>x.link===l.name&&x.text);
  h+='<div class="detsec"><p class="minihead">Что говорят участники об этом звене</p>';
  if(hy.length)hy.forEach(x=>{h+='<div class="textitem">'+esc(x.text)+'</div>';});
  else h+='<p class="note">По этому звену гипотез участников нет.</p>';
  h+='</div>';

  if(f&&f.cross&&f.cross.some(c=>c.answer)){
    h+='<div class="detsec"><p class="minihead">Кросс-функциональный контур · ответы отдела</p>';
    f.cross.forEach((c,i)=>{if(c.answer)h+='<div class="textitem"><b>'+esc(CROSS_Q[i])+'</b><br>'+esc(c.answer)+'</div>';});
    h+='</div>';
  }
  h+='</div>';
  host.innerHTML=h;
}

function renderDash(){
  const host=document.getElementById('dash-body');
  const realSubs=store.load().subs;
  const demoOn=!window.SESSION_DATA&&realSubs.length<DEMO_MIN;
  const subs=demoOn?DEMO_SUBS:realSubs;
  const a=aggregate(subs);
  if(!a.n){host.innerHTML='<div class="panel"><p class="note">Пока нет ни одной анкеты.</p></div>';return;}
  let h='';
  if(demoOn)h+='<div class="panel" style="border-color:#fbbf2455;background:#fbbf240a">'+
    '<p class="note" style="color:var(--amber);margin:0">⚠ ДЕМО-РЕЖИМ: показаны синтетические данные компании-примера. '+
    'Дашборд станет живым после '+DEMO_MIN+' реальных анкет (сейчас '+realSubs.length+'). Демо-данные не попадают в выгрузку.</p></div>';

  /* Сводная статистика */
  h+='<div class="grid3" style="grid-template-columns:repeat(4,1fr)">';
  h+='<div class="stat"><div class="v">'+a.n+'</div><div class="l">анкет</div></div>';
  h+='<div class="stat"><div class="v">'+(a.perScoreMean!=null?fmt(a.perScoreMean,1):'—')+'</div><div class="l">оценка периода (ср.)</div><div class="d">средний балл из анкет · шкала 1–10 (шаг 05)</div></div>';
  h+='<div class="stat"><div class="v" style="font-size:13px;line-height:1.6">'+(a.weak?esc(a.weak.name):'—')+'</div><div class="l">кандидат в ограничения</div><div class="d">минимальный балл среди звеньев</div></div>';
  h+='<div class="stat"><div class="v">'+(a.weak?fmt(a.weak.mean,0):'—')+'</div><div class="l">его балл (0–100)</div><div class="d">среднее по 6 вопросам анкеты · выше = здоровее</div></div>';
  h+='</div>';

  /* Табло звеньев: карточки с графиком, статусом и куратором; клик → детализация причин */
  const formsCur=demoOn?DEMO_CUR:curStore.load().forms;
  h+='<div class="panel"><p class="minihead" style="margin-bottom:10px">Табло звеньев · клик по окну — детализация: почему так</p><div class="linkgrid">';
  a.ranked.forEach((l,li)=>{
    const f=curFormFor(formsCur,l.name);
    const cls=l.mean<45?'crit':l.mean<65?'watch':'ok';
    const pf=f&&f.metrics&&f.metrics.length?
      Math.round(f.metrics.reduce((s,m)=>s+((m.plan>0&&m.fact!=null)?m.fact/m.plan*100:0),0)/f.metrics.length):null;
    h+='<div class="lcard '+cls+(selLinkId===l.id?' sel':'')+'" data-link="'+l.id+'">'+
      '<div class="lc-top"><div><div class="lc-id">0'+(li+1)+'</div>'+
      '<div class="lc-name">'+esc(l.name)+'</div>'+
      '<div class="lc-cur">'+(f?'куратор: '+esc(f.curator):'форма отдела не заполнена')+'</div></div>'+
      '<span class="tag '+l.tagCls+'">'+l.status+'</span></div>'+
      '<div class="lc-body"><div class="lc-score" style="color:'+colorOf(l.mean)+'">'+fmt(l.mean,0)+'</div>'+
      '<div class="lc-spark">'+spark(l.vals,colorOf(l.mean))+'</div></div>'+
      '<div class="lc-kv"><span>σ <b>'+l.sigma.toFixed(1)+'</b></span>'+
      (pf!=null?'<span>П/Ф <b>'+pf+'%</b></span>':'')+
      (f&&f.problems&&f.problems.length?'<span class="lc-prob" data-link="'+l.id+'" title="показать проблемы и варианты решений">проблем <b>'+f.problems.length+'</b> ↓</span>':'')+'</div>'+
      (a.weak&&a.weak.id===l.id?'<div class="lc-flag">ОГРАНИЧЕНИЕ СИСТЕМЫ</div>':'')+
      '</div>';
  });
  h+='</div><p class="note" style="margin:10px 0 0">Балл — средняя оценка звена по анкете (0–100), график — её профиль по вопросам. '+
    'σ — разброс оценок участников этого звена (σ≥0,25 — команда спорит: покажите разброс на сессии, спор оценок — сам по себе данные). '+
    'П/Ф — средний процент выполнения плана по форме отдела; выше 100% — план перевыполнен в среднем. '+
    '«проблем N» — проблемы из кураторской формы «Состояние отдела», по клику открывается их описание и варианты решений. '+
    'По ТОС фокус — одно звено, а не «всё сразу».</p></div>';

  /* Гипотезы */
  h+='<div class="panel"><h2 style="margin-bottom:10px">Гипотезы об узком месте</h2>';
  const tt=a.typeTally;
  if(Object.keys(tt).length){
    h+='<div class="chips">'+Object.keys(TYPES).filter(k=>tt[k]).map(k=>'<span class="chip on" style="cursor:default">'+esc(TYPES[k])+' · '+tt[k]+'</span>').join('')+'</div>';
  }
  if(a.hyps.length)a.hyps.forEach(x=>{
    const tags=[x.link,x.type?TYPES[x.type]:null,x.direction].filter(Boolean)
      .map(t=>'<span class="dmeta" style="border:1px solid var(--line);border-radius:3px;padding:1px 6px">'+esc(t)+'</span>').join(' ');
    h+='<div class="textitem"><div style="margin-bottom:4px">'+tags+'</div>'+esc(x.text)+'</div>';
  });else h+='<p class="note">Пока пусто.</p>';
  h+='</div>';

  /* Почему не 10 */
  h+='<div class="panel"><h2 style="margin-bottom:10px">Почему не 10? Причины по оценке периода</h2>';
  if(a.reasons.length)a.reasons.forEach(r=>{
    h+='<div class="textitem">'+r.filter(Boolean).map(x=>'• '+esc(x)).join('<br>')+'</div>';
  });else h+='<p class="note">Пока пусто.</p>';
  h+='</div>';

  /* Настрой + проценты */
  h+='<div class="panel"><h2 style="margin-bottom:10px">Настрой команды перед сессией</h2>';
  a.resource.forEach(r=>{if(r.n)h+=barRow(esc(r.label),r.mean);});
  h+='<div class="grid3" style="margin-top:12px">';
  a.pcts.forEach(p=>{h+='<div class="stat"><div class="v">'+(p.mean!=null?p.mean.toFixed(0)+'%':'—')+'</div><div class="l">'+esc(p.label)+'</div></div>';});
  h+='</div></div>';

  /* Ретроспектива */
  h+='<div class="panel"><h2 style="margin-bottom:10px">Ретроспектива периода</h2>';
  h+='<h3 class="sub">Достижения и прорывы</h3>';
  if(a.retro.ach.length)a.retro.ach.forEach(x=>{
    h+='<div class="textitem warn"><b>'+esc(x.what)+'</b>'+(x.result?'<br>'+esc(x.result):'')+'</div>';
  });else h+='<p class="note">Пока пусто.</p>';
  h+='<h3 class="sub">Ошибки и уроки</h3>';
  if(a.retro.mis.length)a.retro.mis.forEach(x=>{
    h+='<div class="textitem"><b>'+esc(x.what)+'</b>'+(x.lesson?'<br>Вывод: '+esc(x.lesson):'')+'</div>';
  });else h+='<p class="note">Пока пусто.</p>';
  h+='<h3 class="sub">Что беспокоит</h3>';
  if(a.retro.worry.length)a.retro.worry.forEach(x=>{h+='<div class="textitem fear">'+esc(x)+'</div>';});
  else h+='<p class="note">Пока пусто.</p>';
  h+='</div>';

  /* Благодарности */
  h+='<div class="panel"><h2 style="margin-bottom:10px">Благодарности <span class="dmeta">только для модератора</span></h2>';
  if(a.grats.length)a.grats.forEach(g=>{
    h+='<div class="textitem warn"><i>'+esc(g.to)+'</i> — '+esc(g.what||'')+(g.why?'<br>Условие успеха: '+esc(g.why):'')+'</div>';
  });else h+='<p class="note">Пока пусто.</p>';
  h+='</div>';

  /* Ожидания и страхи */
  h+='<div class="panel"><h2 style="margin-bottom:10px">Ожидания от сессии</h2>';
  h+='<h3 class="sub">Лучший результат</h3>';
  if(a.expects.best.length)a.expects.best.forEach(x=>{h+='<div class="textitem warn">'+esc(x)+'</div>';});
  else h+='<p class="note">Пока пусто.</p>';
  h+='<h3 class="sub">Главные страхи</h3>';
  if(a.expects.fear.length)a.expects.fear.forEach(x=>{h+='<div class="textitem fear">'+esc(x)+'</div>';});
  else h+='<p class="note">Пока пусто.</p>';
  h+='</div>';

  h+='<p class="note">Все ответы анонимны; данные лежат в браузере участника и у модератора. '+
    (demoOn?'Выгрузка содержит только реальные анкеты — сейчас их '+realSubs.length+'.':'')+'</p>';
  host.innerHTML=h;
  /* клик по окну звена → выбор + детализация причин */
  if(!selLinkId||!a.ranked.some(l=>l.id===selLinkId))selLinkId=a.weak?a.weak.id:(a.ranked[0]?a.ranked[0].id:null);
  host.querySelectorAll('.lcard').forEach(c=>{
    c.onclick=()=>{selLinkId=c.dataset.link;
      host.querySelectorAll('.lcard').forEach(x=>x.classList.toggle('sel',x.dataset.link===selLinkId));
      renderLinkDetail(a,formsCur);};
  });
  /* клик по «проблем N» → выбор звена + скролл к разделу проблем */
  host.querySelectorAll('.lc-prob').forEach(sp=>{
    sp.onclick=(e)=>{e.stopPropagation();selLinkId=sp.dataset.link;
      host.querySelectorAll('.lcard').forEach(x=>x.classList.toggle('sel',x.dataset.link===selLinkId));
      renderLinkDetail(a,formsCur);
      const det=document.getElementById('det-problems');
      if(det)det.scrollIntoView({behavior:'smooth',block:'start'});};
  });
  renderLinkDetail(a,formsCur);
}

/* ── Экспорт / импорт / очистка ── */
document.getElementById('exp-json').onclick=()=>{
  const payload={meta:{app:'stratsessiya-test',version:VERSION,exportedAt:new Date().toISOString(),
    links:LINKS,questions:Q,scale:'1..10',reverseIndices:REV,
    normalization:'mean(effective scores)*10',thresholds:{constraint:45,watch:65},sigmaFlag:0.25,
    types:TYPES,directions:DIRS,resource:RESOURCE},
    submissions:store.load().subs};
  download(payload,'stratsessiya-export-'+new Date().toISOString().slice(0,10)+'.json','application/json');
};
document.getElementById('exp-csv').onclick=()=>{
  const subs=store.load().subs;
  const rows=[['id','ts','link','link_name',...Q.map((q,qi)=>'q'+(qi+1)+(REV.includes(qi)?'_rev':'')),'composite_0_100']];
  subs.forEach(s=>LINKS.forEach(l=>{
    const blk=s.links&&s.links[l.id];
    if(!blk||blk.skipped)return;
    const sc=blk.scores||[];
    rows.push([s.id,s.ts,l.id,l.name,...Q.map((_,qi)=>sc[qi]==null?'':sc[qi]),fmt(linkComposite(blk),1)]);
  }));
  const csv=rows.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(';')).join('\r\n');
  download(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}),'stratsessiya-'+new Date().toISOString().slice(0,10)+'.csv');
};
document.getElementById('imp-btn').onclick=()=>document.getElementById('imp-file').click();
document.getElementById('imp-file').addEventListener('change',e=>{
  const files=[...e.target.files];if(!files.length)return;
  const cur=store.load();const ids=new Set(cur.subs.map(s=>s.id));
  let added=0,done=0;
  files.forEach(f=>{
    const rd=new FileReader();
    rd.onload=()=>{
      try{
        const data=JSON.parse(rd.result);
        const subs=Array.isArray(data)?data:(data.submissions||data.subs||[data]);
        subs.forEach(s=>{if(s&&s.id&&s.links&&!ids.has(s.id)){cur.subs.push(s);ids.add(s.id);added++;}});
      }catch(err){alert('Не удалось импортировать '+f.name+': '+err.message);}
      if(++done===files.length){
        store.save(cur);
        document.getElementById('imp-status').textContent='Импортировано анкет: '+added+' (всего '+cur.subs.length+')';
        renderDash();
      }
    };
    rd.readAsText(f);
  });
  e.target.value='';
});
document.getElementById('clear').onclick=()=>{
  if(!confirm('Удалить ВСЕ анкеты из этого браузера?'))return;
  localStorage.removeItem(LS_KEY);localStorage.removeItem(DRAFT_KEY);renderDash();
  document.getElementById('imp-status').textContent='Данные очищены.';
};

/* ── Роутер ── */
function router(){
  const h=location.hash||'#/';
  const dash=h.indexOf('#/svodka')===0;
  const curv=h.indexOf('#/curator')===0;
  const priv=h.indexOf('#/privacy')===0;
  const sess=h.indexOf('#/sess')===0;
  document.getElementById('view-form').hidden=dash||curv||priv||sess;
  document.getElementById('view-dash').hidden=!dash;
  document.getElementById('view-curator').hidden=!curv;
  document.getElementById('view-privacy').hidden=!priv;
  document.getElementById('view-sess').hidden=!sess;
  document.getElementById('nav-form').classList.toggle('on',!dash&&!curv&&!priv&&!sess);
  document.getElementById('nav-dash').classList.toggle('on',dash);
  document.getElementById('nav-cur').classList.toggle('on',curv);
  document.getElementById('nav-sess').classList.toggle('on',sess);
  if(dash)renderDash();else if(curv)renderCurForms();else if(priv)window.scrollTo(0,0);
  else if(sess){if(typeof renderSess==='function')renderSess();}else showStep(curStep);
}
/* Восстановление черновика анкеты (до первого рендера) */
(function(){
  let d=null;try{d=JSON.parse(localStorage.getItem(DRAFT_KEY))}catch(e){}
  if(!d||!d.state||draftPayloadEmpty(d))return;
  restoreDraft(d);
})();
window.addEventListener('hashchange',router);
document.querySelectorAll('.brand').forEach(b=>{b.style.cursor='pointer';b.addEventListener('click',()=>{location.hash='#/';});});
if(window.SESSION_DATA){
  document.getElementById('nav-sess').hidden=false;
  const sm=document.querySelector('.brand small');
  if(sm)sm.textContent='сессионный файл · не для публикации';
  if(!location.hash||location.hash==='#/'||location.hash==='#')location.hash='#/sess';
}
