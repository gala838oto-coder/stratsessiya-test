
'use strict';
/* ═══════════ АНКЕТА ═══════════ */
const state={hypLink:null,hypType:null,hypDir:null,links:{},ach:[],mis:[],grat:[],
  period:{score:null},resource:[null,null,null,null]};
LINKS.forEach(l=>{state.links[l.id]={skipped:false,scores:[null,null,null,null,null,null]};});

/* Одноразовый выбор из чипов */
function chips(containerId, items, onPick){
  const box=document.getElementById(containerId);
  items.forEach(it=>{
    const val=Array.isArray(it)?it[0]:it, label=Array.isArray(it)?it[1]:it;
    const b=el('button','chip',esc(label));b.type='button';b.dataset.v=String(val);
    b.onclick=()=>{const was=b.classList.contains('on');
      [...box.children].forEach(c=>c.classList.remove('on'));
      if(!was)b.classList.add('on');
      onPick(was?null:val);};
    box.appendChild(b);
  });
}
chips('hyp-chips',LINKS.map(l=>[l.id,l.name]),v=>{state.hypLink=v;checkStep0();});
chips('hyp-type',Object.entries(TYPES),v=>{state.hypType=v;});
chips('hyp-dir',DIRS,v=>{state.hypDir=v;});
const hypText=document.getElementById('hyp-text');
hypText.addEventListener('input',checkStep0);
function checkStep0(){
  const ok=state.hypLink&&hypText.value.trim().length>0;
  if(curStep===0)document.getElementById('btn-next').disabled=!ok;
  document.getElementById('nav-hint').style.opacity=ok?'.35':'1';
}

/* Шаг 2: звенья × 6 вопросов */
const linkBlocks=document.getElementById('link-blocks');
LINKS.forEach(l=>{
  const card=el('div','linkcard');
  const head=el('div','linkhead');
  head.appendChild(el('span','linkname',esc(l.name)));
  const skipLab=el('label','skip');
  const skipIn=document.createElement('input');skipIn.type='checkbox';
  skipLab.appendChild(skipIn);skipLab.appendChild(document.createTextNode('не могу оценить'));
  head.appendChild(skipLab);card.appendChild(head);
  const rows=[];
  Q.forEach((q,qi)=>{
    const row=el('div','qrow');
    row.appendChild(el('div','qlabel',esc(q)+(REV.includes(qi)?' *':'')));
    const sc=el('div','scale');
    for(let v=1;v<=10;v++){
      const b=el('button','scale',String(v));b.type='button';b.textContent=v;
      b.onclick=()=>{
        state.links[l.id].scores[qi]=v;
        [...sc.children].forEach(c=>c.classList.toggle('on',+c.textContent===v));
      };
      sc.appendChild(b);
    }
    row.appendChild(sc);
    row.appendChild(scaleLabels('1 — совсем не согласен','10 — полностью согласен'));
    card.appendChild(row);rows.push(row);
  });
  skipIn.onchange=()=>{
    state.links[l.id].skipped=skipIn.checked;
    rows.forEach(r=>r.querySelector('.scale').classList.toggle('off',skipIn.checked));
  };
  linkBlocks.appendChild(card);
});

/* Повторяющиеся строки (достижения, ошибки, благодарности) */
function rowFactory(listId, arr, fields, addBtnId, startRows){
  const listEl=document.getElementById(listId);
  function add(init){
    const item={};fields.forEach(f=>item[f.k]='');
    if(init)Object.assign(item,init);
    arr.push(item);
    const row=el('div','rowitem');
    const rm=el('button','rm','✕');rm.type='button';rm.title='Удалить';
    rm.onclick=()=>{const i=arr.indexOf(item);if(i>-1)arr.splice(i,1);row.remove();};
    row.appendChild(rm);
    fields.forEach((f,fi)=>{
      let inp;
      if(f.type==='select'){
        inp=document.createElement('select');
        inp.innerHTML='<option value="">'+esc(f.ph)+'</option>'+f.options.map(o=>`<option>${esc(o)}</option>`).join('');
        inp.onchange=()=>item[f.k]=inp.value;
        if(init)inp.value=item[f.k]||'';
      }else{
        inp=document.createElement('textarea');inp.rows=f.rows||1;inp.placeholder=f.ph;
        inp.addEventListener('input',()=>item[f.k]=inp.value);
        if(init&&item[f.k])inp.value=item[f.k];
      }
      if(fi>0)inp.style.marginTop='6px';
      if(fi===0)inp.style.width='calc(100% - 24px)';
      row.appendChild(inp);
    });
    listEl.appendChild(row);
  }
  document.getElementById(addBtnId).onclick=()=>add();
  rowFactory._add=rowFactory._add||{};rowFactory._add[listId]=add;
  for(let i=0;i<(startRows||1);i++)add();
}
rowFactory('ach-list',state.ach,[
  {k:'what',ph:'Что конкретно сделали / где прорыв?',rows:1},
  {k:'result',ph:'Измеримый результат (в цифрах/фактах)',rows:1}],'ach-add',1);
rowFactory('mis-list',state.mis,[
  {k:'what',ph:'В чём ошиблись / что не сработало?',rows:1},
  {k:'lesson',ph:'Управленческий вывод на будущее',rows:1}],'mis-add',1);
rowFactory('grat-list',state.grat,[
  {k:'to',type:'select',ph:'Кому…',options:NAMES},
  {k:'what',ph:'За что конкретно?',rows:1},
  {k:'why',ph:'Благодаря чему это стало возможно (условие успеха)?',rows:1}],'grat-add',1);

/* Шаг 5: оценка периода */
const perScale=document.getElementById('period-scale');
for(let v=1;v<=10;v++){
  const b=el('button','scale',String(v));b.type='button';b.textContent=v;
  b.onclick=()=>{state.period.score=v;[...perScale.children].forEach(c=>c.classList.toggle('on',+c.textContent===v));};
  perScale.appendChild(b);
}
document.getElementById('period-labels').appendChild(scaleLabels('1 — провальный','10 — отличный'));

/* Шаг 6: настрой */
const resRows=document.getElementById('resource-rows');
RESOURCE.forEach((r,ri)=>{
  const row=el('div','qrow');
  row.appendChild(el('div','qlabel',esc(r)));
  const sc=el('div','scale');
  for(let v=1;v<=10;v++){
    const b=el('button','scale',String(v));b.type='button';b.textContent=v;
    b.onclick=()=>{state.resource[ri]=v;[...sc.children].forEach(c=>c.classList.toggle('on',+c.textContent===v));};
    sc.appendChild(b);
  }
  row.appendChild(sc);
  row.appendChild(scaleLabels('1 — низкий','10 — высокий'));
  resRows.appendChild(row);
});

/* ── Мастер шагов ── */
const STEP_NAMES=['УЗКОЕ МЕСТО','ОЦЕНКА ЗВЕНЬЕВ','РЕТРОСПЕКТИВА','БЛАГОДАРНОСТИ','ОЦЕНКА ПЕРИОДА','НАСТРОЙ','ОЖИДАНИЯ'];
const steps=[...document.querySelectorAll('#view-form .step')];
let curStep=0;
const btnBack=document.getElementById('btn-back'),btnNext=document.getElementById('btn-next');
function showStep(n){
  curStep=Math.max(0,Math.min(steps.length-1,n));saveDraft();
  steps.forEach(s=>s.classList.toggle('on',+s.dataset.step===curStep));
  document.getElementById('step-name').textContent=STEP_NAMES[curStep];
  document.getElementById('step-num').textContent='ШАГ '+(curStep+1)+' ИЗ '+steps.length;
  document.getElementById('prog-i').style.width=((curStep+1)/steps.length*100)+'%';
  btnBack.style.visibility=curStep===0?'hidden':'visible';
  btnNext.textContent=curStep===steps.length-1?'ОТПРАВИТЬ АНКЕТУ':'ДАЛЕЕ →';
  document.getElementById('nav-hint').style.visibility=curStep===0?'visible':'hidden';
  checkStep0();
  /* последний шаг: отправка возможна только с согласием на обработку ПДн */
  if(curStep===steps.length-1)btnNext.disabled=!consentCheck.checked;
  else if(curStep!==0)btnNext.disabled=false;
  window.scrollTo(0,0);
}
/* согласие на обработку ПДн (обязательное для отправки) */
const consentCheck=document.getElementById('consent-check');
consentCheck.onchange=()=>{
  document.getElementById('consent-box').classList.remove('warn');
  if(curStep===steps.length-1)btnNext.disabled=!consentCheck.checked;
};

/* ── Черновик анкеты: автосохранение и восстановление ── */
const DRAFT_KEY='strat_draft_v1';
let anketaDone=false; /* после отправки черновик больше не сохраняем */
const gv0=id=>{const e=document.getElementById(id);return e?e.value:'';};
function draftPayload(){
  return{curStep,
    state:JSON.parse(JSON.stringify(state)),
    fields:{'hyp-text':hypText.value,'r-worry':gv0('r-worry'),
      'pr-1':gv0('pr-1'),'pr-2':gv0('pr-2'),'pr-3':gv0('pr-3'),
      'expect-best':gv0('expect-best'),'expect-fear':gv0('expect-fear'),
      'pct-fun':gv0('pct-fun'),'pct-capf':gv0('pct-capf'),'pct-capp':gv0('pct-capp')}};
}
function draftPayloadEmpty(p){
  const s=p.state||{};
  if((p.curStep||0)>0)return false;
  if(s.hypLink||s.hypType||s.hypDir)return false;
  if((s.ach||[]).some(r=>r.what||r.result)||(s.mis||[]).some(r=>r.what||r.lesson)||(s.grat||[]).some(g=>g.to||g.what||g.why))return false;
  if(s.period&&s.period.score!=null)return false;
  if((s.resource||[]).some(v=>v!=null))return false;
  if(Object.values(s.links||{}).some(a=>a&&(a.skipped||(a.scores||[]).some(v=>v!=null))))return false;
  if(Object.values(p.fields||{}).some(v=>v&&String(v).trim()))return false;
  return true;
}
function saveDraft(){
  if(anketaDone)return;
  let p;
  try{p=draftPayload()}catch(e){return;}
  try{
    if(draftPayloadEmpty(p))localStorage.removeItem(DRAFT_KEY);
    else localStorage.setItem(DRAFT_KEY,JSON.stringify(p));
  }catch(e){}
}
function restoreDraft(d){
  const s=d.state;
  state.hypLink=s.hypLink||null;state.hypType=s.hypType||null;state.hypDir=s.hypDir||null;
  if(s.links)state.links=s.links;
  if(s.period)state.period=s.period;
  if(s.resource)state.resource=s.resource;
  /* чипы */
  [['hyp-chips',state.hypLink],['hyp-type',state.hypType],['hyp-dir',state.hypDir]].forEach(([id,v])=>{
    if(v==null)return;const box=document.getElementById(id);if(!box)return;
    [...box.children].forEach(c=>c.classList.toggle('on',c.dataset.v===String(v)));
  });
  /* оценки звеньев */
  LINKS.forEach((l,i)=>{
    const card=linkBlocks.children[i];if(!card)return;
    const ans=state.links[l.id];if(!ans)return;
    const skipIn=card.querySelector('.skip input');
    if(skipIn)skipIn.checked=!!ans.skipped;
    card.querySelectorAll('div.scale').forEach((sc,qi)=>{
      const v=(ans.scores||[])[qi];
      [...sc.children].forEach(c=>c.classList.toggle('on',v!=null&&+c.textContent===v));
      sc.classList.toggle('off',!!ans.skipped);
    });
  });
  /* повторяющиеся строки (достижения, ошибки, благодарности) */
  [['ach-list',state.ach,'ach'],['mis-list',state.mis,'mis'],['grat-list',state.grat,'grat']].forEach(([listId,arr,key])=>{
    const saved=s[key]||[];const listEl=document.getElementById(listId);
    const add=rowFactory._add&&rowFactory._add[listId];
    if(!listEl||!add)return;
    listEl.innerHTML='';arr.length=0;
    if(saved.length)saved.forEach(it=>add(it));else add();
  });
  /* шкалы периода и настроя */
  if(state.period&&state.period.score!=null)[...perScale.children].forEach(c=>c.classList.toggle('on',+c.textContent===state.period.score));
  resRows.querySelectorAll('div.scale').forEach((sc,ri)=>{
    const v=(state.resource||[])[ri];
    [...sc.children].forEach(c=>c.classList.toggle('on',v!=null&&+c.textContent===v));
  });
  /* текстовые поля */
  if(d.fields)Object.entries(d.fields).forEach(([id,v])=>{const e=document.getElementById(id);if(e)e.value=v;});
  if(d.curStep>0)curStep=Math.min(d.curStep,steps.length-1);
  const note=el('div','note draft-note');
  note.style.cssText='border:1px solid var(--amber);color:var(--amber);padding:8px 12px;border-radius:8px;margin:0 0 12px;font-size:12px';
  note.textContent='Черновик восстановлен — продолжаем с шага '+(curStep+1)+'. Не забудьте отправить анкету по завершении.';
  const vf=document.getElementById('view-form');
  vf.insertBefore(note,vf.firstChild);
  setTimeout(()=>{if(note.parentNode)note.remove()},12000);
}
window.addEventListener('pagehide',saveDraft);
window.addEventListener('beforeunload',saveDraft);
document.getElementById('view-form').addEventListener('input',saveDraft);
btnBack.onclick=()=>showStep(curStep-1);
btnNext.onclick=()=>{curStep===steps.length-1?submitAnketa():showStep(curStep+1);};

/* Отправка */
const gv=id=>document.getElementById(id).value.trim();
const gnum=id=>{const v=document.getElementById(id).value;return v===''?null:Math.max(0,Math.min(100,+v));};
function submitAnketa(){
  if(!consentCheck.checked){ /* двойная защита: кнопка заблокирована, но проверяем и здесь */
    const box=document.getElementById('consent-box');
    box.classList.add('warn');
    box.scrollIntoView({behavior:'smooth',block:'center'});
    consentCheck.focus();
    return;
  }
  localStorage.removeItem(DRAFT_KEY);
  anketaDone=true;
  const d=store.load();
  const sub={
    id:'a'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
    ts:new Date().toISOString(),
    consent:{given:true,at:new Date().toISOString()},
    hyp:{link:state.hypLink,type:state.hypType,direction:state.hypDir,text:hypText.value.trim()},
    links:JSON.parse(JSON.stringify(state.links)),
    retro:{achievements:state.ach.filter(r=>r.what.trim()||r.result.trim()),
           mistakes:state.mis.filter(r=>r.what.trim()||r.lesson.trim()),
           worry:gv('r-worry')},
    grat:state.grat.filter(g=>g.to||g.what.trim()||g.why.trim()),
    period:{score:state.period.score,
            reasons:['pr-1','pr-2','pr-3'].map(gv).filter(Boolean)},
    resource:state.resource.slice(),
    pct:{fun:gnum('pct-fun'),capFact:gnum('pct-capf'),capPlan:gnum('pct-capp')},
    expect:{best:gv('expect-best'),fear:gv('expect-fear')}
  };
  d.subs.push(sub);
  if(!store.save(d)){alert('Браузер не смог сохранить ответы (хранилище переполнено). Файл с вашими ответами скачан автоматически — передайте его модератору.');download(sub,'strat-anketa-'+sub.id+'.json','application/json');}
  const main=document.getElementById('view-form');
  main.innerHTML='';
  const s=el('div','panel success');
  s.innerHTML='<div class="okcircle">✓</div><h1>Спасибо, анкета принята!</h1>'+
    '<p class="lead" style="margin-top:8px">Ваши ответы сохранены. Нажмите «Посмотреть дашборд» — увидите, во что превращаются ответы участников: пока показываем их на примере демо-компании, ваши оценки уже учтены. А файл со своими ответами скачайте и передайте модератору — он добавит их в общую сводку.</p>';
  const act=el('div','actions mt16');act.style.justifyContent='center';
  const dash=el('button','btn btn-p','ПОСМОТРЕТЬ ДАШБОРД');dash.style.width='auto';
  dash.onclick=()=>location.hash='#/svodka';
  const dl=el('button','btn btn-o','СКАЧАТЬ МОИ ОТВЕТЫ (JSON)');
  dl.onclick=()=>download(sub,'strat-anketa-'+sub.id+'.json','application/json');
  const again=el('button','btn btn-o','ЗАПОЛНИТЬ ЕЩЁ РАЗ');
  again.onclick=()=>location.reload();
  act.appendChild(dash);act.appendChild(dl);act.appendChild(again);
  s.appendChild(act);main.appendChild(s);
  window.scrollTo(0,0);
}
function download(obj,fname,type){
  const blob=obj instanceof Blob?obj:new Blob([JSON.stringify(obj,null,2)],{type:type||'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fname;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
