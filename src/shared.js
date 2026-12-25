const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pad=i=>String(i).padStart(2,'0')
const all=book.flatMap(c=>c.lessons)
const findLesson=id=>all.find(l=>l.id===id)
const chapter=n=>book[n-1]
const group=n=>n<8?'Foundations':n<13?'Computer vision':n<17?'Sequences & language':n<19?'Generation & scale':'Synthesis'
const byGroup=n=>[1,8,13,17,19].includes(n)?`<div class="group">${group(n)}</div>`:''
function localPDF(name,label,page=1){
 const path=`references/${name}.pdf#page=${page}`
 if(bundledPDFs)return `<a href="${path}" target="_blank" rel="noopener">${label} ↗</a>`
 return `<button class="localPDF" data-pdf="${path}">${label} · local PDF</button>`
}
const pdf=l=>l.pages?localPDF(pad(l.n),'Tutorial · p. '+l.pages,l.pages.split('–')[0]):''
document.addEventListener('click',e=>{
 const button=e.target.closest('.localPDF')
 if(!button)return
 const path=button.dataset.pdf
 popup('Local course PDF',`<p>Private course files are separate from the public guide. Use the extracted personal study ZIP for direct links, or place your copy at <b>${esc(path.split('#')[0])}</b> beside these pages.</p>
 <a class="button" target="_blank" rel="noopener" href="${esc(path)}">Open installed PDF · p. ${esc(path.split('=')[1])} ↗</a>`)
})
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
 popup('Final test · 40% of COSC3007',`<p>The assessment PDF describes an individual in-person interview in Weeks 12–13. It gives <b>10 minutes</b> and requires slides on Canvas <b>one day ahead</b>. Check Canvas for your own interview slot.</p>
 <p>The reference book is the main source. Online calculators are allowed. Show the process, cite and reference external tools and sources, and write your own answers. The brief mentions originality checks for written work.</p>
 <p>Ten questions, per-question scores and the optional 15-minute round are practice choices. The brief gives no fixed question count or exact date.</p>
 <div class="weight"><span>80 · Technical</span><span>20 · Clarity</span></div>
 <p>For technical credit, choose an architecture from the data and task, justify the loss and metric, show the calculation and compare an alternative. For clarity, lead with the answer and explain each symbol. Give both a technical explanation and a version a client could understand.</p>
 <h3>Build a 60-second answer</h3>
 <ol><li><b>10 s</b> · Give a direct definition or recommendation.</li><li><b>20 s</b> · Explain the mechanism and its assumptions.</li><li><b>20 s</b> · Show a calculation, shape or concrete example.</li><li><b>10 s</b> · Name a limitation or how you would test it.</li></ol>
 <p>For a 90-second answer, use the extra time to compare an alternative and justify the choice. These timings are practice suggestions.</p>
 <h3>What a strong answer sounds like</h3><p>“I’d report foreground IoU. With 95% background, predicting only background gives 95% accuracy but zero foreground overlap. IoU counts the intersection over the union and ignores true negatives. I’d also check boundary errors on small objects.”</p>
 <p>${localPDF('exam','Read the course brief and rubric')}</p>`)
}
function link(l){return 'index.html#'+l.id}
const supportingLinks={
 instruct:['KerasHub · Gemma 3 response weights','https://keras.io/keras_hub/api/models/gemma3/gemma3_causal_lm_preprocessor/'],
 lora:['KerasHub · default adapter targets','https://keras.io/keras_hub/api/base_classes/backbone/#enablelora-method'],
 letter:['KerasHub · ResNet cropping and padding','https://keras.io/keras_hub/api/models/resnet/resnet_image_converter/'],
 ascent:['Keras · normalization axes','https://keras.io/api/ops/nn/#normalize-function'],
 window:['Keras · sequence windows and target indices','https://keras.io/api/data_loading/timeseries/'],
 cbow:['Stanford · IMDb dataset counts','https://ai.stanford.edu/~amaas/data/sentiment/'],
 gru:['Keras · GRU reset conventions','https://keras.io/api/layers/recurrent_layers/gru/'],
 pipeline:['Keras · global averaging and keepdims','https://keras.io/api/layers/pooling_layers/global_average_pooling2d/']
}
function sourceLinks(l){
 const c=chapter(l.n),extra=supportingLinks[l.id]
 return `<details class="sources"><summary>Book sections &amp; sources</summary><p>François Chollet &amp; Matthew Watson · <a href="${c.url}" target="_blank" rel="noopener">Deep Learning with Python, 3rd ed. · ${esc(c.title)} ↗</a></p><ul>${l.refs.map(slug=>`<li><a href="${c.url}#${slug}" target="_blank" rel="noopener">${esc(slug.replace(/[-_]/g,' '))} ↗</a></li>`).join('')}</ul>${l.context?`<p>${esc(l.context)}</p>`:''}${extra?`<p><a href="${extra[1]}" target="_blank" rel="noopener">${extra[0]} ↗</a></p>`:''}${pdf(l)} ${c.nb?`<p><a href="${c.nb}" target="_blank" rel="noopener">Companion notebook on GitHub ↗</a></p>`:''}</details>`
}
function progress(n,d){return `<div class="meter" role="progressbar" aria-label="Progress" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="${d}"><i style="width:${100*n/d}%"></i></div>`}

