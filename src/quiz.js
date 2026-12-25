const shuffle=xs=>{let a=[...xs];for(let i=a.length-1;i>0;i--){let k=Math.floor(Math.random()*(i+1));[a[i],a[k]]=[a[k],a[i]]}return a}
let historyMap=get('checks',{}),oral=get('oral',{}),mockHistory=get('mocks',[])
let n=Number(location.hash.slice(1))||1, round, timer, minutes=10, scope='all', mix=false, busy=false
if(!chapter(n))n=1
const niceTime=s=>pad(Math.floor(s/60))+':'+pad(s%60)
const deeper=l=>({...l,...l.follow,key:l.id+'.follow',title:l.title+' · Follow-up'})
const spokenKey=l=>l.key||l.id
const working=`<label class="field">Working and sources · optional<textarea rows="3" id="working" placeholder="Formula, substitution, units or axes, assumptions and any tools you used…"></textarea></label><p class="fine">For self-review only. Working stays on this question and is never graded.</p>`
const mistakes=()=>all.filter(l=>historyMap[l.id]===false)
function page(html){
 root.innerHTML=html;window.scrollTo(0,0)
}
function home(){
 clearInterval(timer);round=null;busy=false;header(n)
 root.className='practice'
 let c=chapter(n),bad=mistakes(),correct=c.lessons.filter(l=>historyMap[l.id]===true).length,said=c.lessons.filter(l=>oral[l.id]).length
 let recent=mockHistory[0], revisit=all.flatMap(l=>[l,deeper(l)]).filter(l=>oral[spokenKey(l)]==='again')
 page(`<div class="kicker">COSC3007 &nbsp; / &nbsp; Final test</div><h1>Practice room</h1><p class="lede">Check the calculation, then explain the reasoning out loud.</p>
 <div class="practicegrid">
 <section class="card"><div class="kicker">By chapter</div><h2>Chapter practice</h2>
 <label class="field">Choose a chapter<select id="chapter">${book.map(b=>`<option value="${b.n}" ${b.n===n?'selected':''}>${pad(b.n)} · ${b.short}</option>`).join('')}</select></label>
 <p>${c.goal}</p>
 <div class="row between small"><span>${correct} / ${c.lessons.length} checks correct</span><span>${said} / ${c.lessons.length} spoken</span></div>${progress(correct,c.lessons.length)}
 <div class="row"><button class="primary" id="start">Start ${c.lessons.length} checks →</button><button id="speak">Oral Q&amp;A</button><button id="deeper">Follow-ups · ${c.lessons.filter(l=>oral[spokenKey(deeper(l))]).length}/${c.lessons.length}</button></div><p class="small">Checks give instant feedback. Explain the core idea aloud, then try a worked follow-up for each lesson.</p></section>
 <section class="card" id="mock"><div class="kicker">Practice format · 10 questions</div><h2>Mock interview</h2>
 <label class="field">Question pool<select id="scope"><option value="all">All 20 chapters</option><option value="tutorial">Tutorials · chapters 8–14</option><option value="first">Foundations · chapters 1–7</option><option value="last">Chapters 15–20</option></select></label>
 <div class="row modes"><button data-min="10">10 min · PDF</button><button data-min="15">15 min · extra practice</button></div>
 <label class="mix"><input id="mix" type="checkbox"> Mix in follow-up questions</label>
 <p id="pace"></p><button id="begin" class="primary">Start interview →</button>
 <p class="small">No microphone or automated grading. Speak first, then compare answers and score yourself out of 80 + 20.</p></section></div>
 <div class="row between"><h2>Review queue</h2><div class="row">${revisit.length?`<button id="revisit">Revisit spoken prompts (${revisit.length})</button>`:''}<button id="retry" ${bad.length?'':'disabled'}>Retry missed checks (${bad.length})</button></div></div>
 <p class="small">${bad.length?'These are checks you missed on your most recent attempt. Correct answers clear them.':'No missed checks to review. Select any chapter below to practise.'}</p>
 ${recent?`<div class="prompt"><div class="kicker">Last interview · ${recent.minutes} min</div><b>${recent.tech}/80 technical &nbsp; + &nbsp; ${recent.clear}/20 clarity &nbsp; = &nbsp; ${recent.tech+recent.clear}/100</b><p class="small">Self-assessment · ${esc(recent.date)}</p></div>`:''}
 <div class="tracker">${book.map(c=>`<button data-n="${c.n}"><span class="mono">${pad(c.n)}</span><span>${c.short}</span><span class="dots">${c.lessons.map(l=>`<i class="${historyMap[l.id]===undefined?'':historyMap[l.id]?'pass':'fail'}"></i>`).join('')}</span><span class="mono">${c.lessons.filter(l=>historyMap[l.id]).length}/${c.lessons.length}</span></button>`).join('')}</div>
 <p class="fine">Each dot represents one scored check in lesson order. Green means correct, orange means revisit. Progress is stored in this browser when available. Questions are original practice prompts, not an official test bank.</p>`)
 $('#chapter').onchange=e=>choose(+e.target.value)
 $$('[data-n]').forEach(x=>x.onclick=()=>choose(+x.dataset.n))
 $('#mix').checked=mix;$('#mix').onchange=e=>mix=e.target.checked
 $('#scope').value=scope;$('#scope').onchange=e=>scope=e.target.value
 function pace(){
  $$('[data-min]').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.min===minutes))
  $('#pace').textContent=`Aim for ${minutes*6} seconds per answer. One continuous timer. Answers appear after the round.`
 }
 $$('[data-min]').forEach(x=>x.onclick=()=>{minutes=+x.dataset.min;pace()});pace()
 $('#start').onclick=()=>start('check',shuffle(c.lessons))
 $('#deeper').onclick=()=>start('oral',shuffle(c.lessons.map(deeper)))
 $('#speak').onclick=()=>start('oral',shuffle(c.lessons))
 if(revisit.length)$('#revisit').onclick=()=>start('oral',shuffle(revisit))
 $('#retry').onclick=()=>start('check',shuffle(bad))
 $('#begin').onclick=()=>{
  let range=book.filter(c=>scope==='all'||scope==='tutorial'&&c.n>=8&&c.n<=14||scope==='first'&&c.n<8||scope==='last'&&c.n>14)
  let pools=range.map(c=>shuffle(c.lessons)),items=[]
  while(items.length<10)for(let pool of shuffle(pools)){if(pool.length)items.push(pool.pop());if(items.length===10)break}
  start('mock',mix?items.map((l,i)=>i%2?deeper(l):l):items)
 }
}
function choose(k){
 n=k;try{history.replaceState(null,'','#'+n)}catch{}home()
}
function start(mode,items){
 busy=true;$('#bar nav a.active').onclick=e=>{e.preventDefault();$('#exit')?.click()}
 round={mode,items,index:0,results:[],drafts:[],completed:new Set(),deadline:Date.now()+minutes*60000}
 if(mode==='check')check()
 else if(mode==='oral')spoken()
 else {mock();timer=setInterval(tick,250)}
}
function frame(label,body,timed=false){
 let {index:i,items}=round,l=items[i]
 page(`<div class="session">
 <div class="row between"><button id="exit">← Practice room</button><span class="small">${label} · ${i+1} / ${items.length}</span>${timed?'<strong id="clock" role="timer"></strong>':''}</div>
 ${progress(i,items.length)}
 <div class="kicker">Chapter ${pad(l.n)} · ${chapter(l.n).short}</div>
 ${body}</div>`)
 $('#exit').onclick=()=>{
  if(timed){
   popup('End the interview?',`<p>You can score the completed answers now. Unanswered questions receive zero. The timer continues while this is open.</p><div class="row"><button id="keep">Keep going</button><button class="primary" id="finish">End &amp; review</button></div>`)
   $('#keep').onclick=()=>modal.close();$('#finish').onclick=()=>Date.now()>=round.deadline?tick():gradeMock()
  }else home()
 }
}
function next(label,fn){
 $('#next').textContent=round.index+1===round.items.length?label:'Next question →'
 $('#next').onclick=()=>{round.index++;if(round.index===round.items.length)finish();else fn()}
}
function check(){
 let {items,index:i}=round,l=items[i],[q,a,...rest]=l.check,why=rest.pop(),numeric=a.startsWith('='),order=a.startsWith('>'),right=numeric?a.slice(1):order?a.slice(1).split('>'):a
 let choices=numeric?[]:shuffle(order?right:[a,...rest]),picked=[]
 if(order&&choices.join()===right.join())choices.reverse()
 frame(numeric?'Calculation':order?'Order the steps':'Multiple choice',`<h2>${esc(q)}</h2>
 <form id="response">${numeric?working:''}${numeric?'<label class="field">Your answer · number only<input type="text" inputmode="decimal" id="number" autocomplete="off" required placeholder="Enter a value"></label>':order?'<p class="small">Select the steps in order. Select a numbered step to remove it.</p><div id="order"></div>':choices.map((x,j)=>`<label class="choice"><input type="radio" required name="option" value="${j}"> ${esc(x)}</label>`).join('')}
 <button class="primary" id="submit">Check answer</button></form><div id="feedback" aria-live="polite"></div>`)
 function buttons(){
  $('#order').innerHTML=choices.map((x,j)=>`<button type="button" data-item="${j}" class="choice">${picked.includes(x)?'<b>'+(picked.indexOf(x)+1)+'</b>':'○'} ${esc(x)}</button>`).join('')
  $$('[data-item]').forEach(x=>x.onclick=()=>{let a=choices[x.dataset.item];picked=picked.includes(a)?picked.filter(v=>v!==a):[...picked,a];buttons()})
  $('#submit').disabled=picked.length!==choices.length
 }
 if(order)buttons()
 if(numeric)$('#number').oninput=e=>e.target.setCustomValidity('')
 $('#response').onsubmit=e=>{
  e.preventDefault()
  if($('#submit').disabled)return
  let v=numeric?$('#number').value.trim().replace(/−/g,'-'):order?picked:choices[+$('input:checked').value]
  if(numeric){
   if(/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(v))v=v.replaceAll(',','')
   if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v)||!Number.isFinite(+v)){
    $('#number').setCustomValidity('Use a number with a decimal point if needed. Omit units.');$('#number').reportValidity();return
   }
  }
  let ok=numeric?Math.abs(+v-Number(right))<1e-8:order?JSON.stringify(v)===JSON.stringify(right):v===right
  historyMap[l.id]=ok;put('checks',historyMap);round.results.push({l,ok})
  $$('#response input,#response button').forEach(x=>x.disabled=true)
  $('#submit').hidden=true
  $('#feedback').innerHTML=`<div class="feedback ${ok?'good':'wrong'}"><b>${ok?'Correct':'Review this one'} · ${esc(order?right.join(' → '):right)}</b><p>${esc(why)}</p>${reviewLink(l)}</div><button class="primary" id="next"></button>`
  next('See results',check);$('#next').focus()
 }
}
function reviewLink(l){return `<a class="small" href="${link(l)}" target="_blank" rel="noopener">Review · ${l.title} ↗</a>`}
function spoken(){
 let l=round.items[round.index]
 frame(l.key?'Worked follow-up':'Oral Q&amp;A',`<h2>${esc(l.q)}</h2><p>Answer aloud. Include a mechanism, an example and a limit.</p>${working}<button id="reveal" class="primary">Reveal model answer</button><div id="compare"></div>`)
 $('#reveal').onclick=()=>{
  $('#reveal').hidden=true
  $('#compare').innerHTML=`<div class="feedback"><p>${esc(l.a)}</p>${reviewLink(l)}</div><div class="row"><button id="again">Needs work</button><button class="primary" id="yes">Explained it clearly</button></div>`
  function mark(ok){oral[spokenKey(l)]=ok?'clear':'again';put('oral',oral);round.results.push({l,ok});if(++round.index<round.items.length)spoken();else finish()}
  $('#again').onclick=()=>mark(false);$('#yes').onclick=()=>mark(true)
 }
}
function mock(){
 let {items,index:i,drafts}=round,l=items[i]
 frame('Interview',`<h2>${esc(l.q)}</h2><p class="small" id="target"></p><label class="field">Optional notes while speaking<textarea id="draft" rows="4" placeholder="Formula, units, assumptions, example or sources…">${esc(drafts[i]||'')}</textarea></label><div class="row between"><button id="skip">Skip</button><button class="primary" id="answered">Finish answer →</button></div><p class="fine">The timer runs continuously. Finish an answer even if you only spoke it. Skipped questions count as zero. Notes stay in this session.</p>`,true)
 $('#draft').oninput=e=>drafts[i]=e.target.value
 function advance(ok){
  // A click may arrive after the deadline but before the next timer callback.
  if(Date.now()>=round.deadline){tick();return}
  if(ok)round.completed.add(i)
  if(i===items.length-1)gradeMock()
  else{round.index++;mock()}
 }
 $('#skip').onclick=()=>advance(false);$('#answered').onclick=()=>advance(true);tick()
}
function tick(){
 if(!$('#clock'))return
 let left=Math.max(0,Math.ceil((round.deadline-Date.now())/1000))
 $('#clock').textContent=niceTime(left)
 $('#target').textContent='Aim for '+Math.floor(left/(10-round.index))+' seconds per remaining answer. '+round.completed.size+' finished.'
 if(!left){round.completed.add(round.index);gradeMock(true)}
}
function gradeMock(expired=false){
 if(modal.open)modal.close()
 clearInterval(timer)
 let {items,drafts,completed}=round;$('#bar nav a.active').onclick=e=>{e.preventDefault();home()}
 page(`<div class="session"><div class="kicker">${expired===true?'Time is up':'Interview complete'} · ${minutes} minutes</div><h1>Score your answers</h1>
 <p>Use the model answers as a guide. Score technical correctness from 0–8 per question and clarity from 0–2. This practice scale preserves the course weighting. It is a self-assessment.</p>
 <p class="small">Technical · 0 absent, 2 fragments, 4 partial, 6 mostly correct, 8 complete and justified. Clarity · 0 unclear, 1 understandable, 2 concise and logical. Skipped items receive zero. If time expired mid-answer, score only what you managed to say.</p>
 <form id="grades">${items.map((l,i)=>`<section class="card"><div class="kicker">Question ${i+1} · Chapter ${pad(l.n)}</div><h3>${esc(l.q)}</h3>
 ${drafts[i]?`<blockquote>${esc(drafts[i])}</blockquote>`:''}<p>${esc(l.a)}</p>${reviewLink(l)}
 ${completed.has(i)?`<div class="row">${[8,2].map((v,k)=>`<label class="field">${k?'Clarity':'Technical'} / ${v}<select id="s${i}-${k}" required><option value="">Score</option>${Array.from({length:v+1},(_,p)=>'<option>'+p+'</option>').join('')}</select></label>`).join('')}</div>`:'<p>Skipped · 0 / 10</p>'}</section>`).join('')}
 <button class="primary">See results →</button></form></div>`)
 $('#grades').onsubmit=e=>{
  e.preventDefault()
  round.results=items.map((l,i)=>{let tech=+($('#s'+i+'-0')?.value||0),clear=+($('#s'+i+'-1')?.value||0);return {l,tech,clear,ok:tech>=7&&clear===2}})
  finish()
 }
}
function finish(){
 busy=false;header(n)
 $('#bar nav a.active').onclick=e=>{e.preventDefault();home()}
 let {mode,results}=round,bad=results.filter(x=>!x.ok).map(x=>x.l),score=results.length-bad.length,isMock=mode==='mock',title=score+' / '+results.length+(mode==='oral'?' explained clearly':' correct'),detail=''
 if(isMock){
  let tech=results.reduce((a,x)=>a+x.tech,0),clear=results.reduce((a,x)=>a+x.clear,0)
  title=(tech+clear)+' / 100'
  detail=`<p>${tech}/80 technical · ${clear}/20 clarity</p><p class="small">Self-scored practice. Revisit questions with fewer than 7 technical points or below 2 for clarity.</p>`
  mockHistory.unshift({tech,clear,minutes,date:new Date().toLocaleDateString()});put('mocks',mockHistory.slice(0,12))
 }
 page(`<div class="session"><div class="kicker">Round complete</div><h1>${title}</h1>${detail}
 <div class="row"><button id="return" class="primary">Practice room</button>${bad.length?'<button id="repeat">Retry '+bad.length+' '+(mode==='check'?'checks':'spoken prompts')+'</button>':''}</div>
 <h3>Review by topic</h3>${results.map(x=>`<details class="result"><summary><span class="${x.ok?'ok':'warn'}">${isMock?(x.tech+x.clear)+'/10':x.ok?'✓':'↻'}</span> ${x.l.title}</summary><p><b>${esc(mode==='check'?x.l.check[0]:x.l.q)}</b></p><p>${mode==='check'?esc(x.l.check[1].replace(/^[=>]/,'').replaceAll('>',' → '))+' · '+esc(x.l.check.at(-1)):esc(x.l.a)}</p>${reviewLink(x.l)}</details>`).join('')}</div>`)
 $('#return').onclick=home
 if(bad.length)$('#repeat').onclick=()=>start(mode==='check'?'check':'oral',shuffle(bad))
}
window.addEventListener('hashchange',()=>{if(!busy)choose(chapter(+location.hash.slice(1))?+location.hash.slice(1):n)})
home()

