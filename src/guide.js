const done=new Set(get('done',[]))
let current
function side(q=''){
 let query=q.trim().toLowerCase()
 $('#chapters').innerHTML=book.map(c=>{
  let active=c.n===current.n,match=c.lessons.filter(l=>[c.short,c.title,pad(c.n),l.title,l.q,l.a,l.follow.q,l.follow.a,l.context,...l.refs.map(x=>x.replace(/-/g,' ')),...l.steps.flat()].join(' ').toLowerCase().includes(query))
  if(!match.length)return ''
  return (!query?byGroup(c.n):'')+`<a href="#${match[0].id}" class="ch ${active?'selected':''}"><span>${pad(c.n)}</span>${c.short}${c.lessons.every(l=>done.has(l.id))?'<b class="ok">✓</b>':''}</a>`+
  (query||active?`<div class="subs">${match.map(l=>`<a class="${l===current?'here':''} ${done.has(l.id)?'done':''}" ${l===current?'aria-current="location"':''} href="#${l.id}"><span>${done.has(l.id)?'✓':'·'}</span>${l.title}</a>`).join('')}</div>`:'')
 }).join('')||'<p class="small">No matches. Try a concept or a chapter number.</p>'
 $('#read').innerHTML=`<span>Reviewed</span><b>${done.size} / ${all.length}</b>${progress(done.size,all.length)}`
 $$('#chapters a').forEach(a=>a.onclick=navigateLesson)
}
function highlightedCode(source,spans){
 // Python's tokenizer counts Unicode code points. Keep the original whitespace and escape every run.
 const chars=Array.from(source)
 const text=(start,end)=>esc(chars.slice(start,end).join(''))
 let pos=0,html=''
 for(const [start,end,kind] of spans){
  html+=text(pos,start)+'<span class="py-'+kind+'">'+text(start,end)+'</span>'
  pos=end
 }
 return html+text(pos)
}
function notebook(c,range,context){
 popup('Code reader · '+pad(c.n),`<p>Original companion notebook · ${c.cells.length} nonempty code cells in notebook order. Read-only. The setup and backend-specific cells are included. Course handouts may use a different backend.</p>
 <div class="row"><a href="${c.nb}" target="_blank" rel="noopener">GitHub ↗</a><a href="${c.nb.replace('https://github.com/','https://colab.research.google.com/github/')}" target="_blank" rel="noopener">Open in Colab ↗</a></div>
 <div class="row modes" id="filtercells"><button data-range="part" aria-pressed="true">Related cells · ${range?.join('–')}</button><button data-range="all" aria-pressed="false">Whole notebook</button></div>
 ${context?`<p class="reader-note" id="context">${esc(context)}</p>`:''}
 <input type="search" id="cellsearch"  placeholder="Search code, notes and sections…" aria-label="Search this notebook">
 <div id="cells"></div><details><summary>Notebook license</summary><pre>${esc(licenseText)}</pre></details>`)
 let part=!!range
 $('#filtercells').hidden=!range
 let refresh=()=>{
  let query=$('#cellsearch').value.toLowerCase().trim(),prev=''
  if($('#context'))$('#context').hidden=!part
  $('#cells').innerHTML=c.cells.filter(([n,t,s])=>(!part||n>=range[0]&&n<=range[1])&&[n,t,s,...(c.notes?.[n]||[])].join(' ').toLowerCase().includes(query)).map(([n,t,s,spans])=>{
   let h=prev===t?'':`<h3>${esc(t)}</h3>`;prev=t
   const [info,fix]=c.notes?.[n]||[]
   const annotation=info?`<aside class="reader-note"><b>Study note · cell ${n}</b><p>${esc(info)}</p>${fix?`<details><summary>Suggested change · Python</summary><pre>${esc(fix)}</pre></details>`:''}</aside>`:''
   return h+annotation+`<div class="cell">${fix?'<small>Original notebook · </small>':''}<small>Cell ${n}</small><pre><code class="language-python">${highlightedCode(s,spans)}</code></pre></div>`
  }).join('')||'<p>No matching cells.</p>'
 }
 $$('[data-range]').forEach(b=>b.onclick=()=>{
  part=b.dataset.range==='part'
  $$('[data-range]').forEach(x=>x.setAttribute('aria-pressed',x===b))
  refresh()
 })
 $('#cellsearch').oninput=refresh;refresh()
}
function lessonMarkup(l){
 return `<details class="lesson" id="lesson-${l.id}" open>
  <summary><h2><span class="ordinal">${pad(l.j+1)}</span><span>${l.title}</span><span class="tick ok" aria-label="Reviewed">✓</span></h2></summary>
  <div class="lbody">
   <div class="ltext"><div class="question">${esc(l.q)}</div><p class="explain">${esc(l.a)}</p></div>
   <section class="lab" aria-label="${esc(l.title)} example"></section>
   <div class="lmore">
    <div class="notes">${l.steps.map(([label,body],i)=>`<div><span class="num">${i+1}</span><div><b>${esc(label)}</b>${esc(body)}</div></div>`).join('')}</div>
    <details class="follow"><summary><span>Follow-up</span> ${esc(l.follow.q)}</summary><p>${esc(l.follow.a)}</p></details>
    <div class="row between lesson-tools">
     <div class="row small">${pdf(l)} ${chapter(l.n).cells?'<button class="code">Code reader</button>':''}</div>
     <button class="review"></button>
    </div>
    ${sourceLinks(l)}
   </div>
  </div>
 </details>`
}

function chapterNav(c){
 const prev=chapter(c.n-1),next=chapter(c.n+1)
 return `<footer>
  <div class="row between">
   <button id="backtop">↑ Chapter top</button>
   <a class="button primary" href="quiz.html#${c.n}">Practice chapter ${pad(c.n)} →</a>
  </div>
  <div class="move">
   ${prev?`<a href="#${prev.lessons[0].id}"><small>← Chapter ${pad(prev.n)}</small>${prev.short}</a>`:'<span></span>'}
   ${next?`<a href="#${next.lessons[0].id}"><small>Chapter ${pad(next.n)} →</small>${next.short}</a>`:'<a href="quiz.html#mock"><small>Next →</small>Mock interview</a>'}
  </div>
  <p class="fine">Personal study notes · Original diagrams and worked examples. Numeric demonstrations use illustrative inputs unless identified as tutorial results. Review marks are saved in this browser when storage is available.</p>
 </footer>`
}

function updateReview(l){
 const section=$('#lesson-'+l.id),b=section.querySelector('.review'),reviewed=done.has(l.id)
 section.querySelector('.tick').hidden=!reviewed
 b.textContent=reviewed?'✓ Reviewed':'Mark as reviewed'
 b.setAttribute('aria-pressed',reviewed)
 $('.chips a[data-id="'+l.id+'"]').classList.toggle('done',reviewed)
 const lessons=chapter(l.n).lessons
 $('#chapterCount').textContent=`${lessons.length} lessons · ${lessons.filter(x=>done.has(x.id)).length} reviewed`
}

function updateFolds(){
 const open=$$('.lesson[open]').length
 $('#expand').hidden=open===$$('.lesson').length
 $('#collapse').hidden=open===0
}

function mountChapter(c){
 header(c.n)
 $('#bar nav .active').onclick=navigateLesson
 $('#sidetoggle').onclick=()=>setSide(document.documentElement.dataset.side==='closed')
 setSide(get('side',true),false)
 document.title=pad(c.n)+' · '+c.short+' · Visual guide'
 root.className='layout'
 root.innerHTML=`<div class="library-panel">
  <button id="browse" aria-controls="library" aria-expanded="false">Chapters &amp; search <span class="mono">${pad(c.n)} / 20</span></button>
  <aside id="library"><input id="lessonSearch" type="search" placeholder="Search 20 chapters…" aria-label="Search chapters and lessons"><button id="bookmap">Book index <span>20 chapters ↗</span></button><div id="read"></div><div id="chapters"></div></aside>
 </div>
 <article>
  <div class="chapterhead">
   <div><div class="kicker">Chapter ${pad(c.n)} · ${group(c.n)}</div><h1>${c.short}</h1><p class="lede">${c.goal}</p></div>
   <div class="chapterbar">
    <span class="small" id="chapterCount"></span>
    <div class="row"><button id="expand" hidden>Expand all</button><button id="collapse">Collapse all</button></div>
   </div>
  </div>
  <div class="chips" role="navigation" aria-label="Lessons in this chapter">${c.lessons.map(l=>`<a href="#${l.id}" data-id="${l.id}"><b>${pad(l.j+1)}</b>${l.title}</a>`).join('')}</div>
  ${c.lessons.map(lessonMarkup).join('')}
  ${chapterNav(c)}
 </article>`

 liveLabs.length=0
 for(const l of c.lessons){
  const section=$('#lesson-'+l.id)
  showLab(l.id,section.querySelector('.lab'))
  if(c.cells)section.querySelector('.code').onclick=()=>notebook(c,l.range,l.context)
  section.ontoggle=()=>{updateFolds();followScroll()}
  section.querySelector('.review').onclick=()=>{
   if(done.has(l.id))done.delete(l.id);else done.add(l.id)
   put('done',[...done]);updateReview(l);side($('#lessonSearch').value)
  }
  updateReview(l)
 }
 function setOpen(open){
  for(const section of $$('.lesson'))section.open=open
  updateFolds()
  $(open?'#collapse':'#expand').focus({preventScroll:true})
 }
 $('#collapse').onclick=()=>setOpen(false)
 $('#expand').onclick=()=>setOpen(true)
 $('#backtop').onclick=()=>{
  scrollTo({top:0,behavior:scrollBehavior()})
  $('.chapterbar button:not([hidden])').focus({preventScroll:true})
 }
 $('#bookmap').onclick=bookIndex
 $$('.chips a').forEach(a=>a.onclick=navigateLesson)
 lastPlotWidth=plotWidth()
 $('#lessonSearch').oninput=e=>{side(e.target.value);$('#chapters').scrollTop=0}
 $('#browse').onclick=()=>{
  const open=$('#library').classList.toggle('open')
  $('#browse').setAttribute('aria-expanded',open)
  if(open){$('#lessonSearch').focus({preventScroll:true});scrollNav()}
 }
}

function scrollBehavior(){
 return matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
}

// Follow the reading position without rebuilding any of the interactive examples.
function followScroll(){
 const sections=$$('.lesson')
 const marker=Math.min(160,window.innerHeight*.28)
 const visible=sections.findLastIndex(s=>s.getBoundingClientRect().top<=marker)
 const l=chapter(current.n).lessons[Math.max(0,visible)]
 if(l===current)return
 current=l
 put('last',l.id)
 markChip()
 const old=$('#chapters .here'),a=$('#chapters .subs a[href="#'+l.id+'"]')
 if(old){old.classList.remove('here');old.removeAttribute('aria-current')}
 if(a){
  a.classList.add('here');a.setAttribute('aria-current','location')
  const list=$('#chapters')
  if(!$('#lessonSearch').value && (a.offsetTop<list.scrollTop || a.offsetTop+a.offsetHeight>list.scrollTop+list.clientHeight))scrollNav()
 }
}

function renderGuide(animate=false){
 const l=findLesson(location.hash.slice(1))||findLesson(get('last','sets'))||all[0]
 const query=searchJump
 searchJump=''
 const sameChapter=current?.n===l.n
 current=l;put('last',l.id)
 if(!sameChapter)mountChapter(chapter(l.n))
 $('#library').classList.remove('open')
 $('#browse').setAttribute('aria-expanded','false')
 $('#lessonSearch').value=''
 side();scrollNav();markChip()
 const section=$('#lesson-'+l.id)
 section.open=true
 if(query&&[l.follow.q,l.follow.a].some(t=>t.toLowerCase().includes(query)))section.querySelector('.follow').open=true
 updateFolds()
 const behavior=animate&&sameChapter?scrollBehavior():'instant'
 if(l.j===0)window.scrollTo({top:0,behavior})
 else section.scrollIntoView({block:'start',behavior})
}

// Keep existing lesson URLs usable, even after their section has been collapsed.
let searchJump=''
function navigateLesson(e){
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
 searchJump=(modal.open?$('#indexsearch')?.value:$('#lessonSearch')?.value)?.trim().toLowerCase()||''
 if(modal.open)modal.close()
 if(e.currentTarget.hash===location.hash){
  e.preventDefault()
  renderGuide(true)
 }
}
function scrollNav(){
 const a=$('#chapters .here'),b=$('#chapters')
 if(a)b.scrollTop=Math.max(0,a.offsetTop-b.clientHeight*.35)
}
function markChip(){
 for(const a of $$('.chips a')){
  const on=a.dataset.id===current.id
  a.classList.toggle('here',on)
  if(on&&a.parentNode.scrollWidth>a.parentNode.clientWidth)a.parentNode.scrollLeft=a.offsetLeft-a.parentNode.clientWidth/2+a.offsetWidth/2
 }
}
// Charts carry exact values in data-tip. One floating box serves every chart on the page.
const tipBox=document.createElement('div')
tipBox.className='tip';tipBox.hidden=true;document.body.append(tipBox)
function showTip(e){
 const t=e.target.closest?.('[data-tip]')
 if(!t){tipBox.hidden=true;return}
 tipBox.innerHTML=t.dataset.tip;tipBox.hidden=false
 const r=tipBox.getBoundingClientRect(),gap=14
 let x=e.clientX+gap,y=e.clientY+gap
 if(x+r.width>innerWidth-8)x=e.clientX-r.width-gap
 if(y+r.height>innerHeight-8)y=e.clientY-r.height-gap
 tipBox.style.left=Math.max(8,x)+'px';tipBox.style.top=Math.max(8,y)+'px'
}
document.addEventListener('pointermove',showTip,{passive:true})
document.addEventListener('pointerdown',showTip,{passive:true})
// Plots are drawn at the width of their figure. Redraw them when that width changes.
let lastPlotWidth=0,resizeTimer
function redrawSoon(wait=150){
 clearTimeout(resizeTimer)
 resizeTimer=setTimeout(()=>{const w=plotWidth();if(w!==lastPlotWidth){lastPlotWidth=w;liveLabs.forEach(f=>f())}},wait)
}
window.addEventListener('resize',()=>redrawSoon())
// The sidebar can be hidden to give the lessons the whole window. The choice is remembered.
function setSide(open,save=true){
 document.documentElement.dataset.side=open?'open':'closed'
 const b=$('#sidetoggle')
 b.setAttribute('aria-expanded',open)
 b.setAttribute('aria-label',open?'Hide sidebar':'Show sidebar')
 if(save){put('side',open);redrawSoon(260);if(open)scrollNav()}
}
document.addEventListener('keydown',e=>{
 if(e.key!=='['||e.ctrlKey||e.metaKey||e.altKey||modal.open||e.target.closest('input,textarea,select'))return
 setSide(document.documentElement.dataset.side==='closed')
})
window.addEventListener('scroll',()=>{tipBox.hidden=true;followScroll()},{passive:true})
window.addEventListener('hashchange',()=>renderGuide(true))
renderGuide()

// Each row groups the original chapter links under the lesson that explains them.
function bookIndex(){
 popup('Book index',`<p>François Chollet and Matthew Watson · Deep Learning with Python, third edition. Each lesson groups related book sections. Use the section links for the full text and figures.</p>
 <input type="search" id="indexsearch" placeholder="Find a topic or a section…" aria-label="Find book section"><div id="directory"></div>`)
 const populate=()=>{
  const q=$('#indexsearch').value.trim().toLowerCase()
  $('#directory').innerHTML=book.map(c=>{
   let a=c.lessons.filter(l=>[l.title,c.title,c.short,pad(c.n),l.follow.q,l.follow.a,...l.refs].join(' ').replaceAll('-',' ').toLowerCase().includes(q))
   if(!a.length)return ''
   return `<details class="indexitem" ${q||current.n===c.n?'open':''}><summary>${pad(c.n)} &nbsp; ${esc(c.title)}</summary>${a.map(l=>`<div class="indexrow"><a href="#${l.id}" class="jump">${done.has(l.id)?'✓ ':''}${l.title} →</a>
   <div>${l.refs.map(ref=>`<a href="${c.url}#${ref}" target="_blank" rel="noopener">${esc(ref.replace(/[-_]/g,' '))} ↗</a>`).join(' · ')}</div></div>`).join('')}</details>`
  }).join('')||'<p>No matching sections.</p>'
  $$('.jump').forEach(x=>x.onclick=navigateLesson)
 }
 $('#indexsearch').oninput=populate;populate()
}
function introExample(i){
 const digit=['000000000','011111110','000000110','000001100','000011000','000110000','000110000','001100000','000000000']
 if(i===0)return row(board(6,6,(x,y,s)=>tile(x,y,s,(x+y)%2?muted:grid,.32)+(x===2&&y===2?dot((x+.5)*s,(y+.5)*s,7,violet):Math.abs(x-2)*Math.abs(y-2)===2?dot((x+.5)*s,(y+.5)*s,4,green):''),19),'→',tag('8 legal knight moves',green))
 if(i===1)return flow(['“Win a free trip”','win × 1 · free × 1','Learned weights','Spam score'],2)
 let patch=(m)=>board(9,9,(x,y,s)=>tile(x,y,s,[blue,green,orange][m],digit[y][x]==='1'&&(m===0||(m===1?y===1:y>1))?.92:.07),10)
 return row('<div>'+patch(0)+cap('Pixels')+'</div>','→',pair('<div>'+patch(1)+cap('Top stroke')+'</div>','<div>'+patch(2)+cap('Diagonal')+'</div>'),'→','<div class="seven">7</div>')
}

