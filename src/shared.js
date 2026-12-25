const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pad=i=>String(i).padStart(2,'0')
const all=book.flatMap(c=>c.lessons)
const findLesson=id=>all.find(l=>l.id===id)
const chapter=n=>book[n-1]
const group=n=>n<8?'Foundations':n<13?'Computer vision':n<17?'Sequences & language':n<19?'Generation & scale':'Synthesis'
const byGroup=n=>[1,8,13,17,19].includes(n)?`<div class="group">${group(n)}</div>`:''
const pdf=(l)=>l.pages?`<a href="references/${pad(l.n)}.pdf#page=${l.pages.split('–')[0]}" target="_blank" rel="noopener">Tutorial · p. ${l.pages} ↗</a>`:''
const get=(k,f)=>{try{return JSON.parse(localStorage.getItem('cosc-v1.'+k))??f}catch{return f}}
const put=(k,v)=>{try{localStorage.setItem('cosc-v1.'+k,JSON.stringify(v))}catch{}}
const root=$('#app'), modal=$('#modal')
const sideIcon=`<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="1.5" y="2.5" width="13" height="11" rx="2.2"/><path d="M6 2.5v11"/></svg>`
const themeIcon=`<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 1.8a6.2 6.2 0 0 1 0 12.4z" fill="currentColor"/></svg>`
function header(n=1){
 $('#bar').innerHTML=`<div class="wrap">${quiz?'':`<button class="icon" id="sidetoggle" aria-controls="library" title="Hide or show the sidebar  [">${sideIcon}</button>`}
 <a class="brand" href="index.html">Deep learning <span>COSC3007</span></a>
 <nav aria-label="Pages"><a href="index.html#${chapter(n).lessons[0].id}" class="${quiz?'':'active'}">Visual guide</a><a class="${quiz?'active':''}" href="quiz.html#${n}">Practice</a></nav>
 <div class="tools"><button id="exam">Exam brief</button><button class="icon" id="theme" aria-label="Switch color theme" title="Light or dark">${themeIcon}</button></div></div>`
 $('#theme').onclick=()=>{let t=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=t;put('theme',t)}
 $('#exam').onclick=brief
}
document.documentElement.dataset.theme=get('theme',matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')
function popup(title,body){
 modal.innerHTML=`<div class="modalhead"><h2>${title}</h2><button id="close" aria-label="Close">✕</button></div><div class="modalbody">${body}</div>`
 $('#close').onclick=()=>modal.close()
 modal.showModal();modal.scrollTop=0
}
modal.onclick=e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)modal.close()}
function brief(){
 popup('Final test · 40% of COSC3007',`<p>The assessment PDF describes an individual in-person interview in Weeks 12–13. It gives <b>10 minutes</b> and requires slides on Canvas <b>one day ahead</b>. It also mentions written answers, showing mathematical working and citing tools and sources. Confirm the latest instructions and your slot on Canvas.</p>
 <p>The possible January 17 or 23 dates, 15-minute duration and ten-question count come from your provisional information. The practice room supports either duration with ten questions.</p>
 <div class="weight"><span>80 · Technical</span><span>20 · Clarity</span></div>
 <h3>Build a 60-second answer</h3>
 <ol><li><b>10 s</b> · Give a direct definition or recommendation.</li><li><b>20 s</b> · Explain the mechanism and its assumptions.</li><li><b>20 s</b> · Show a calculation, shape or concrete example.</li><li><b>10 s</b> · Name a limitation or how you would test it.</li></ol>
 <p>For a 90-second answer, use the extra time to compare an alternative and justify the choice. These timings are practice suggestions.</p>
 <h3>What a strong answer sounds like</h3><p>“I’d report foreground IoU. With 95% background, predicting only background gives 95% accuracy but zero foreground overlap. IoU counts the intersection over the union and ignores true negatives. I’d also check boundary errors on small objects.”</p>
 <p><a href="references/exam.pdf" target="_blank" rel="noopener">Read the course brief and rubric ↗</a></p>`)
}
function link(l){return 'index.html#'+l.id}
function sourceLinks(l){
 let c=chapter(l.n)
 return `<details class="sources"><summary>Book sections &amp; sources</summary><p>François Chollet &amp; Matthew Watson · <a href="${c.url}" target="_blank" rel="noopener">Deep Learning with Python, 3rd ed. · ${esc(c.title)} ↗</a></p><ul>${l.refs.map(slug=>`<li><a href="${c.url}#${slug}" target="_blank" rel="noopener">${esc(slug.replace(/[-_]/g,' '))} ↗</a></li>`).join('')}</ul>${pdf(l)} ${c.nb?`<p><a href="${c.nb}" target="_blank" rel="noopener">Companion notebook on GitHub ↗</a></p>`:''}</details>`
}
function progress(n,d){return `<div class="meter" role="progressbar" aria-label="Progress" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="${d}"><i style="width:${100*n/d}%"></i></div>`}

