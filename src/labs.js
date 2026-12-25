// Each lab defines its own inputs and a pure redraw. The controls stay mounted while dragging.
const labs = {}, liveLabs = []
function lab(id, controls, draw) { labs[id]={controls,draw} }
// Short option lists become segmented buttons. Long lists keep a dropdown.
const segmentable=a=>a.length<=4&&a.every(x=>x.length<=24)
function showLab(id,host){
  const {controls,draw}=labs[id], initial=controls.map(c=>Array.isArray(c[1]) ? c[2]??0 : c[4]), state=[...initial]
  host.innerHTML=`<div class="knobs">${controls.map(([label,a,b,s,v],i)=>{
   if(!Array.isArray(a))return `<label class="slider"><span>${label}</span><output></output><input aria-label="${esc(label)}" type="range" min="${a}" max="${b}" step="${s}" value="${v}" data-k="${i}"></label>`
   if(segmentable(a))return `<div class="segfield"><span>${label}</span><div class="seg" role="radiogroup" aria-label="${esc(label)}" data-k="${i}">${a.map((x,j)=>`<button type="button" role="radio" data-v="${j}">${x}</button>`).join('')}</div></div>`
   return `<label class="choose"><span>${label}</span><select data-k="${i}">${a.map((x,j)=>`<option value="${j}">${x}</option>`).join('')}</select></label>`
  }).join('')}<button class="reset" title="Reset example" aria-label="Reset example">↺</button></div><div class="drawing" aria-live="polite"></div>`
  const fields=[...host.querySelectorAll('[data-k]')], body=host.lastElementChild
  const sync=()=>fields.forEach(f=>{
   const v=state[f.dataset.k],visible=controls[f.dataset.k][5]
   if(visible)f.closest('label').hidden=!visible(state)
   if(f.classList.contains('seg'))for(const b of f.children){const on=+b.dataset.v===v;b.setAttribute('aria-checked',on);b.tabIndex=on?0:-1}
   else{f.value=v;if(f.type==='range')f.previousElementSibling.value=f.value.replace('-','−')}
  })
  const refresh=()=>{body.innerHTML=draw(...state)}
  for(const f of fields){
   const i=+f.dataset.k
   if(f.classList.contains('seg')){
    f.onclick=e=>{const b=e.target.closest('button');if(!b)return;state[i]=+b.dataset.v;sync();refresh()}
    f.onkeydown=e=>{
     const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!d)return
     e.preventDefault();const n=f.children.length;state[i]=(state[i]+d+n)%n;sync();refresh();f.children[state[i]].focus()
    }
   }else f.oninput=()=>{state[i]=+f.value;sync();refresh()}
  }
  host.querySelector('.reset').onclick=()=>{initial.forEach((v,i)=>state[i]=v);sync();refresh()}
  sync();refresh()
  liveLabs.push(refresh)
}
const blue='var(--blue)',orange='var(--orange)',green='var(--green)',ink='var(--fg)',grid='var(--grid)',muted='var(--muted)',violet='var(--violet)',amber='var(--amber)',faint='var(--faint)',card='var(--card)'
// Categorical hues in the fixed order of the shared palette.
const colors=[blue,orange,green,amber]
const seq=(n,f=i=>i)=>Array.from({length:n},(_,i)=>f(i)), times=(n,f)=>seq(n,f).join('')
const fmt=(x,n=2)=>(+x.toFixed(n)+'').replace('-','−'), count=n=>n.toLocaleString('en-US'), pct=x=>fmt(100*x,1)+'%',sum=a=>a.reduce((x,y)=>x+y,0)
const r=(label,min,max,value,step=1,visible)=>[label,min,max,step,value,visible], pick=(label,s,initial=0)=>[label,s.split('|'),initial]
// The number a readout is about: ink by default, tinted only when it matches a coloured mark.
const tag=(s,color)=>color?`<strong style="--c:${color}">${s}</strong>`:`<strong>${s}</strong>`
const note=s=>`<div class="readout">${s}</div>`
const cap=s=>`<div class="cap">${s}</div>`
const row=(...a)=>`<div class="visualrow">${a.join('')}</div>`
const pair=(...a)=>`<div class="compare">${a.map(x=>`<div>${x}</div>`).join('')}</div>`
const legend=(...a)=>`<div class="legend">${a.map(([t,c,k])=>`<span><i class="${k||'line'}" style="--c:${c}"></i>${t}</span>`).join('')}</div>`
// A pipeline. Stages before the highlighted one are already complete.
const flow=(a,active=-1)=>`<div class="flow">${a.map((x,i)=>`<span class="${i<active?'past':i===active?'lit':''}">${x}</span>`).join('<i aria-hidden="true"></i>')}</div>`
const strip=(a,active=[],color=blue)=>`<div class="strip">${a.map((x,i)=>`<span style="--c:${active.includes(i)?color:grid}" class="${active.includes(i)?'hot':''}">${x}</span>`).join('')}</div>`
// Axis ticks at 1, 2, 2.5 or 5 times a power of ten.
function ticks(a,b,n=5){
 const span=(b-a)||1,mag=10**Math.floor(Math.log10(span/n)),step=[1,2,2.5,5,10].map(m=>m*mag).find(s=>span/s<=n)||10*mag,out=[]
 for(let v=Math.ceil(a/step-1e-9)*step;v<=b+step*1e-9;v+=step)out.push(Math.abs(v)<step*1e-6?0:+v.toPrecision(12))
 return out
}
const percentTick=v=>Math.round(v*100)+'%'
const compact=v=>(Math.abs(v)>=1e6?+(v/1e6).toPrecision(3)+'M':Math.abs(v)>=1e4?+(v/1e3).toPrecision(3)+'k':+(+v).toPrecision(3)+'').replace('-','−')
// Horizontal bars share one value axis. One hue unless a bar is singled out or a palette gives meaning.
function bars(labels,values,max=Math.max(...values,1),display=x=>fmt(x),active=-1,palette,tf=display===pct?percentTick:compact){
 const tk=ticks(0,max,4).filter(v=>v<=max*1.0001),at=v=>Math.min(100,Math.max(0,100*v/max))
 return `<div class="bars">${labels.map((t,i)=>`<div class="${active===i?'on':''}"><span>${t}</span><div class="track">${tk.map(v=>`<s style="left:${at(v)}%"></s>`).join('')}<i class="${!palette&&active>=0&&active!==i?'quiet':''}" style="width:${at(values[i])}%;background:${palette?palette[i%palette.length]:blue}"></i></div><b>${display(values[i],i)}</b></div>`).join('')}
 <div class="axis"><span></span><div>${tk.map(v=>`<em style="left:${at(v)}%">${tf(v)}</em>`).join('')}</div><span></span></div></div>`
}
// Fixed diagrams keep a readable minimum size and scroll sideways on narrow screens.
const wide=(w,h,s,alt)=>`<div class="scrollx">${svg(w,h,s,alt,'wide').replace('<svg ',`<svg style="min-width:${Math.round(w*.8)}px" `)}</div>`
const svg=(w,h,s,alt,cls='')=>`<svg role="img" aria-label="${alt}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="${cls}">${s}</svg>`
const rect=(x,y,w,h,c,o=1,rx=0)=>`<rect x="${x}" y="${y}" width="${Math.max(0,w)}" height="${Math.max(0,h)}" fill="${c}" opacity="${o}" rx="${rx}"/>`
const line=(x,y,X,Y,c=grid,width=1,d='')=>`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="${width}" stroke-dasharray="${d}" stroke-linecap="round"/>`
const dot=(x,y,r,c=blue)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
// Text gets a halo in the card color so labels stay legible over lines.
const textHue={[blue]:'var(--blue-t)',[orange]:'var(--orange-t)',[green]:'var(--green-t)',[violet]:'var(--violet-t)',[amber]:'var(--amber-t)'}
const txt=(x,y,t,c=ink,size=12,anchor='middle',weight=400)=>`<text x="${x}" y="${y}" fill="${textHue[c]||c}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}" class="${c===card?'':'halo'}">${t}</text>`
const path=(points,c=blue,w=2,d='')=>`<polyline fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${d}" points="${points.map(p=>p.map(v=>+v.toFixed(2)).join(',')).join(' ')}"/>`
const area=(points,c=blue,o=.12)=>`<polygon fill="${c}" opacity="${o}" points="${points.map(p=>p.map(v=>+v.toFixed(2)).join(',')).join(' ')}"/>`
// A straight arrow with a drawn head, so no SVG ids are needed.
function arrow(x,y,X,Y,c=ink,w=1.8,head=7,d=''){
 const a=Math.atan2(Y-y,X-x),L=Math.hypot(X-x,Y-y)
 if(L<1)return ''
 const h=Math.min(head,L*.6),bx=X-h*Math.cos(a),by=Y-h*Math.sin(a)
 return line(x,y,bx,by,c,w,d)+`<polygon fill="${c}" points="${X},${Y} ${bx+h*.5*Math.sin(a)},${by-h*.5*Math.cos(a)} ${bx-h*.5*Math.sin(a)},${by+h*.5*Math.cos(a)}"/>`
}
const board=(w,h,cell,size=14)=>`<div class="board" style="max-width:${w*size}px">${svg(w*size,h*size,times(w*h,i=>cell(i%w,Math.floor(i/w),size,i)),'Grid of '+w+' by '+h+' values')}</div>`
const tile=(x,y,s,c,o=1,t='')=>rect(x*s+.5,y*s+.5,s-1,s-1,c,o,s<18?1:2.5)+(t!==''?`<text x="${(x+.5)*s}" y="${(y+.5)*s+s*.15}" fill="${ink}" font-size="${s*.4}" text-anchor="middle" class="val">${t}</text>`:'')
// Signed heat map: orange is positive, blue is negative, the outline marks the cells in use.
function matrix(a,hi=[],size=34){
 const m=Math.max(1e-9,...a.flat().map(v=>Math.abs(+v)||0))
 return board(a[0].length,a.length,(x,y,s,i)=>{
  const v=+a[y][x],on=hi.includes(i)
  return rect(x*s+1,y*s+1,s-2,s-2,v>0?orange:v<0?blue:'var(--chip)',v?.13+.5*Math.abs(v)/m:1,3)+
   (on?`<rect x="${x*s+2}" y="${y*s+2}" width="${s-4}" height="${s-4}" rx="3" fill="none" stroke="${ink}" stroke-width="2.4"/>`:'')+
   `<text x="${(x+.5)*s}" y="${(y+.5)*s+4.5}" fill="${ink}" font-size="${s*.38}" font-weight="${on?700:400}" text-anchor="middle" class="val">${String(a[y][x]).replace('-','−')}</text>`
 },size)
}
const sigmoid=x=>1/(1+Math.exp(-x)), softmax=a=>{let ex=a.map(x=>Math.exp(x-Math.max(...a)));return ex.map(x=>x/sum(ex))}
const shape=(w,h,l)=>`<div class="shape">${board(w,h,(x,y,s)=>tile(x,y,s,blue,.3+.5*((x+y)%3)/3),Math.min(19,116/w))}${cap(l)}</div>`
// A feature map drawn as a block: front face = height × width, depth = channels.
function cube(w,h,d,label,c=blue,o=1){
 const k=Math.max(2,d),W=w+k+3,H=h+k+3,j='stroke-linejoin="round" stroke-width="1.2"'
 return `<div class="cube" style="opacity:${o}">${svg(W,H,
  `<polygon points="1.5,${k+1.5} ${k+1.5},1.5 ${k+w+1.5},1.5 ${w+1.5},${k+1.5}" fill="${c}" fill-opacity=".42" stroke="${c}" ${j}/>`+
  `<polygon points="${w+1.5},${k+1.5} ${w+k+1.5},1.5 ${w+k+1.5},${h+1.5} ${w+1.5},${h+k+1.5}" fill="${c}" fill-opacity=".62" stroke="${c}" ${j}/>`+
  `<rect x="1.5" y="${k+1.5}" width="${w}" height="${h}" fill="${c}" fill-opacity=".2" stroke="${c}" ${j}/>`,label)}${cap(label)}</div>`
}
// Plots are drawn at the real width of the figure they sit in, so their text keeps its size on any screen.
let figureWidth=560
function plotWidth(max=640){
 const d=[...document.querySelectorAll('.drawing')].find(x=>x.clientWidth)
 if(d)figureWidth=d.clientWidth-2*parseFloat(getComputedStyle(d).paddingLeft)
 return Math.max(260,Math.min(max,Math.floor(figureWidth/10)*10))
}
// Cartesian frame with nice ticks. body(X,Y) draws in data coordinates.
function plot({w=plotWidth(),h,x,y,xt,yt,xLabel='',yLabel='',xf=compact,yf=compact,body,alt,m={},zero=true}){
 h=h||Math.round(Math.min(310,Math.max(200,w*.5)))
 xt=xt||ticks(...x,Math.max(3,Math.min(8,Math.round(w/70))));yt=yt||ticks(...y,5)
 const M={l:54,r:16,t:yLabel?26:12,b:xLabel?42:26,...m},X=v=>M.l+(v-x[0])/((x[1]-x[0])||1)*(w-M.l-M.r),Y=v=>h-M.b-(v-y[0])/((y[1]-y[0])||1)*(h-M.t-M.b)
 let g=''
 for(const v of yt)g+=line(M.l,Y(v),w-M.r,Y(v),zero&&v===0&&y[0]<0?faint:grid,1)+txt(M.l-8,Y(v)+4,yf(v),muted,11,'end')
 for(const v of xt)g+=(zero&&v===0&&x[0]<0?line(X(v),M.t,X(v),h-M.b,faint,1):'')+line(X(v),h-M.b,X(v),h-M.b+4,faint,1)+txt(X(v),h-M.b+17,xf(v),muted,11)
 g+=line(M.l,h-M.b,w-M.r,h-M.b,faint,1)
 if(yLabel)g+=txt(M.l-8,13,yLabel,muted,11.5,'start')
 if(xLabel)g+=txt(M.l+(w-M.l-M.r)/2,h-7,xLabel,muted,11.5)
 return svg(w,h,g+body(X,Y,{w,h,M}),alt||yLabel+' against '+xLabel,'plot')
}
// Line chart over integer steps 1…n. Hover a column for exact values.
function chart(lines,lo,hi,xTitle,yTitle,marker=-1,o={}){
 const n=lines[0][1].length,x0=o.x0??1,vals=lines.flatMap(l=>l[1])
 if(lo==null){const a=Math.min(0,...vals),b=Math.max(0,...vals),p=(b-a||1)*.08;lo=a<0?a-p:0;hi=b>0?b+p:0}
 const cs=o.colors||colors,f=o.fmt||(v=>fmt(v,3)),w=plotWidth()
 // Name each line at its end when the ends sit well apart; otherwise fall back to a legend.
 const hh=Math.round(Math.min(310,Math.max(200,w*.5)))-68,ends=lines.map(l=>l[1][n-1]).sort((a,b)=>a-b)
 const direct=w>=480&&lines.length>1&&ends.every((v,i)=>!i||(v-ends[i-1])/(hi-lo)*hh>=14)
 return (direct?'':legend(...lines.map(([t],i)=>[t,cs[i]])))+plot({w,m:direct?{r:20+7*Math.max(...lines.map(l=>l[0].length))}:{},x:[x0,x0+n-1],y:[lo,hi],xLabel:xTitle,yLabel:yTitle,xt:ticks(x0,x0+n-1,Math.min(8,n-1)).filter(Number.isInteger),yf:o.yf,yt:o.yt,alt:yTitle+' by '+xTitle,body:(X,Y,{M,h})=>
  (o.band?rect(X(o.band[0]),M.t,X(o.band[1])-X(o.band[0]),h-M.t-M.b,o.band[2]||orange,.1):'')+
  lines.map(([t,a],i)=>path(a.map((v,j)=>[X(x0+j),Y(v)]),cs[i],2,o.dash?.[i]||'')+(direct?txt(X(x0+n-1)+8,Y(a[n-1])+4,t,ink,11.5,'start'):'')).join('')+
  (marker<0?'':line(X(x0+marker),M.t,X(x0+marker),h-M.b,muted,1,'3 3')+lines.map(([,a],i)=>`<circle cx="${X(x0+marker)}" cy="${Y(a[marker])}" r="5" fill="${cs[i]}" stroke="var(--card)" stroke-width="2"/>`).join(''))+
  seq(n,j=>{const s=X(x0+1)-X(x0);return `<g class="col"><line class="cross" x1="${X(x0+j)}" x2="${X(x0+j)}" y1="${M.t}" y2="${h-M.b}"/><rect class="hit" x="${X(x0+j)-(j?s/2:0)}" y="${M.t}" width="${j===0||j===n-1?s/2:s}" height="${h-M.t-M.b}" data-tip="${esc(`<b>${xTitle} ${x0+j}</b>`+lines.map(([t,a],i)=>`<div class="row"><span><i style="background:${cs[i]}"></i>${t}</span><span>${f(a[j])}</span></div>`).join(''))}"/></g>`}).join('')
 })
}
// A selectable comparison lays every option's path out together. The chosen one is at full strength, the rest are dimmed.
function routes(id,label,rows,initial=0) {
 lab(id,[[label,rows.map(a=>a[0]),initial]],i=>`<div class="routes">${rows.map((r,j)=>`<div class="${j===i?'on':''}"><span class="rname">${r[0]}</span>${flow(r[1].split('→'),j===i?r[3]??1:-1)}</div>`).join('')}</div>`+note(rows[i][2]))
}
lab('sets',[pick('Example','Handwritten chess rules|Spam from word counts|Handwritten digit classifier',2)],i=>{
 const names=['Artificial intelligence','Machine learning','Deep learning'],desc=['Includes programs with hand-written rules','Learn from examples','Learn a hierarchy of features']
 return `<div class="nest">${times(3,j=>`<div style="--c:${[violet,green,blue][j]}" class="${i===j?'chosen':''}"><b>${names[j]}</b> <small>${desc[j]}</small>`)}${'</div>'.repeat(3)}</div>`+
 introExample(i)+note(['The programmer supplied the decision rules. No examples were needed.','The model learns weights for features the programmer chose.','The network learns both the intermediate features and the decision. All three categories apply.'][i])
})
lab('separate',[r('Cutoff r²',.05,1.25,.45,.05)],t=>{
 let pts=seq(42,i=>{let a=i*2.4,r=i<16?.09+.43*(i%7)/6:.73+.34*(i%9)/8;return [r*Math.cos(a),r*Math.sin(a),r*r,i<16]})
 return wide(460,177,line(10,91,195,91)+line(102,9,102,171)+`<circle cx="102" cy="91" r="${72*Math.sqrt(t)}" fill="none" stroke="${muted}" stroke-dasharray="4 3"/>`+txt(214,94,'→',muted,19)+line(238,91,450,91)+line(241+t*155,32,241+t*155,145,muted,1.5,'3 3')+txt(342,162,'Squared distance →',muted)+pts.map(([x,y,d,label],i)=>dot(102+72*x,91+72*y,3.6,label?blue:orange)+dot(241+d*155,54+(i*31)%73,3.6,label?blue:orange)).join(''),'Two rings become two groups by squared radius')+note(`${tag(pts.filter(p=>(p[2]<t)===p[3]).length+' / 42')} classified correctly. Move the cutoff into the gap between the two groups.`)
})
// Bars for values between −1 and 1, drawn out from a center line.
function dbars(labels,values,display=v=>fmt(v,2),active=-1){
 return `<div class="bars diverge">${labels.map((t,i)=>{const v=Math.max(-1,Math.min(1,values[i]));return `<div class="${active===i?'on':''}"><span>${t}</span><div class="track"><s style="left:50%"></s><i style="position:absolute;left:${v<0?50+50*v:50}%;width:${50*Math.abs(v)}%;background:${v<0?orange:blue}"></i></div><b>${display(values[i],i)}</b></div>`}).join('')}
 <div class="axis"><span></span><div><em style="left:0">−1</em><em style="left:50%;transform:translateX(-50%)">0</em><em style="left:100%">1</em></div><span></span></div></div>`
}
const pow10=v=>v===0?'1':`10<tspan dy="-5" font-size="9">${fmt(v,0)}</tspan>`
lab('learn',[r('Starting weight',0,4,.5,.1),r('Learning rate',.01,.35,.08,.01)],(w,e)=>{
 let g=4*(2*w-4),v=w-e*g,L=x=>(2*x-4)**2,top=Math.max(12,L(w),L(v))*1.15,dx=Math.min(.7,top*.22/Math.max(Math.abs(g),.01))
 return flow(['x = 2','× '+w,'ŷ = '+fmt(2*w),'Target 4'],2)+plot({x:[-2,6],y:[0,top],xLabel:'Weight w',yLabel:'Loss L(w) = (2w − 4)²',h:236,alt:'Loss curve with one gradient step',body:(X,Y)=>{
  const t=a=>[X(a),Y(L(w)+g*(a-w))]
  const delta=g?[(0-L(w))/g,(top-L(w))/g]:[-dx,dx]
  const left=Math.max(-dx,Math.min(...delta)),right=Math.min(dx,Math.max(...delta))
  return path(seq(161,i=>-2+i/20).filter(a=>L(a)<=top).map(a=>[X(a),Y(L(a))]),faint,2)+
   line(...t(w+left),...t(w+right),orange,2,'5 3')+line(X(w),Y(L(w)),X(w),Y(0),blue,1,'2 3')+line(X(v),Y(L(v)),X(v),Y(0),green,1,'2 3')+
   arrow(X(w),Y(L(w)),X(v),Y(L(v)),ink,1.6)+dot(X(w),Y(L(w)),6,blue)+dot(X(v),Y(L(v)),6,green)+
   txt(X(w),Y(L(w))-12,'w = '+fmt(w),blue,12,'middle',650)+txt(X(v)+(v>2?-11:11),Y(L(v))+4,'w′ = '+fmt(v),green,12,v>2?'end':'start',650)
 }})+legend(['Before the step',blue,'dot'],['After one step',green,'dot'],['Slope at w = gradient',orange,'dash'])+
 note(`Gradient ${fmt(g)} · w′ = ${w} − ${e} × (${fmt(g)}) = ${tag(fmt(v,3))}. ${L(v)>L(w)?'The step overshot. Try a smaller rate.':g===0?'At the minimum.':'The new prediction is '+fmt(2*v,3)+'.'}`)
})
lab('generate',[pick('Prefix','The sky is|The soup is|The model is'),pick('Append','First choice|Second choice|Third choice')],(i,j)=>{
 let a=[['blue','clear','dark'],['hot','salty','cold'],['trained','small','wrong']][i]
 return bars(a,[.55,.3,.15],1,pct,j)+flow([['The sky is','The soup is','The model is'][i],a[j],'Predict again'],1)+note('Illustrative probabilities. The chosen token now becomes part of the next input.')
})
lab('evidence',[r('New cameras (%)',0,100,30)],p=>bars(['Familiar','New camera','Overall'],[.98,.63,.98-.0035*p],1,pct)+note('Example with fixed group accuracies. The overall score changes with the camera mix, even if the model never changes.'))
lab('tensor',[pick('Tensor','Scalar|Vector|Matrix|Image batch|Video batch',3)],i=>{
 let s=[[],[5],[3,5],[64,28,28],[4,12,28,28,3]][i],n=s.reduce((a,b)=>a*b,1)
 const names=[[],['entries'],['rows','columns'],['samples','height','width'],['samples','frames','height','width','channels']][i]
 const pic=[board(1,1,(x,y,u)=>tile(x,y,u,blue,.45,'7'),50),
  board(5,1,(x,y,u)=>tile(x,y,u,blue,.16+.1*x,[3,1,4,1,5][x]),44),
  board(5,3,(x,y,u)=>tile(x,y,u,blue,.14+.09*((2*x+y)%5),(3*x+2*y)%10),40),
  cube(96,96,54,'64 stacked 28 × 28 images'),
  row(...seq(4,j=>cube(56,56,26,'sample '+(j+1))))][i]
 return `<div class="tensorpic">${pic}</div><div class="axes">${s.length?s.map((v,j)=>`<span style="--c:${colors[j%4]}"><b>${v}</b>${names[j]}<small>axis ${j}</small></span>`).join('<i>,</i>'):`<span style="--c:${muted}"><b>( )</b>no axes<small>rank 0</small></span>`}</div>`+
 note(`Rank ${s.length} · shape (${s.join(', ')}) · ${tag(count(n))} entries · ${count(n*4)} bytes at float32. Blocks are schematic.`)
})
lab('batch',[r('Batch size',4,32,16,4),r('Samples',64,128,101)],(b,n)=>board(16,Math.ceil(n/16),(x,y,s,i)=>i<n?tile(x,y,s,colors[Math.floor(i/b)%4],.8):'',16)+note(`Read by row. Each color run is one batch of ${b}. ${tag(Math.ceil(n/b)+' updates')} · final batch ${n%b||b}.`))
lab('dot',[pick('Inspect row','Row 1|Row 2'),pick('Output','Unit 1|Unit 2'),r('Bias for both',-3,3,1)],(i,j,b)=>{
 let X=[[2,1,-1],[-1,0,3]],W=[[1,-1],[2,1],[-1,2]],z=(a,k)=>sum(X[a].map((x,h)=>x*W[h][k]))+b
 return row(matrix(X,seq(3,k=>i*3+k)),'×',matrix(W,[j,j+2,j+4]),'+ '+b+' → ReLU →',matrix(seq(2,a=>seq(2,k=>Math.max(0,z(a,k)))),[2*i+j]))+note(X[i].map((v,k)=>'('+v+' × '+W[k][j]+')').join(' + ')+' + ('+b+') = '+z(i,j)+' → '+tag(Math.max(0,z(i,j))))
})
lab('warp',[pick('Transformation','x + y|ReLU(x−y)|Both hidden units',2)],i=>{
 const ps=[[0,0],[1,0],[0,1],[1,1]],w=Math.min(340,plotWidth()),h=Math.round(w*.78),score=([x,y])=>[x+y,Math.max(x-y,0),Math.abs(x-y)][i]
 const label=([x,y])=>x!==y,col=p=>label(p)?orange:blue,stack={},wrong=ps.filter(p=>(score(p)>.5)!==label(p)).length
 const left=plot({w,h,x:[-.45,1.45],y:[-.45,1.45],xt:[0,1],yt:[0,1],xLabel:'Input x',yLabel:'Input y',m:{l:34},alt:'XOR inputs in the plane',
  body:(X,Y)=>ps.map(p=>dot(X(p[0]),Y(p[1]),10,col(p))+txt(X(p[0]),Y(p[1])-17,'('+p+')',muted,11.5)).join('')})
 const right=plot({w,h,x:[-.3,2.3],y:[0,1],xt:[0,.5,1,1.5,2],yt:[],xf:v=>fmt(v,1),xLabel:['Score x + y','Score ReLU(x − y)','Score ReLU(x − y) + ReLU(y − x)'][i],yLabel:'One hidden score',m:{l:14},alt:'Scores on one axis with a threshold',
  body:(X,Y,{M,h})=>rect(X(.5),M.t,X(2.3)-X(.5),h-M.t-M.b,orange,.07)+line(X(.5),M.t,X(.5),h-M.b,ink,1.4,'5 4')+
   txt(X(.5)+7,M.t+14,'predict 1',orange,11.5,'start',650)+txt(X(.5)-7,M.t+14,'predict 0',blue,11.5,'end',650)+
   ps.map(p=>{const v=score(p),k=stack[v]=(stack[v]||0)+1,ok=(v>.5)===label(p),cy=Y(.05+.22*k)
    return dot(X(v),cy,10,col(p))+(ok?'':`<circle cx="${X(v)}" cy="${cy}" r="15" fill="none" stroke="${ink}" stroke-width="2"/>`)+txt(X(v)+(v>1.9?-18:18),cy+4,'('+p+')'+(ok?'':' ✗'),ok?muted:ink,11.5,v>1.9?'end':'start',ok?400:650)}).join('')})
 return pair(left,right)+legend(['Label 1 · bits differ',orange,'dot'],['Label 0 · bits equal',blue,'dot'])+
 note(`${tag((4-wrong)+' / 4 correct',wrong?orange:green)} at threshold 0.5. `+['x + y puts (1,1) at 2, past the threshold. A single linear score cannot rank XOR.','ReLU(x − y) separates (1,0) but sends (0,1) to zero.','The two ReLU units sum to |x − y|. One threshold now separates the classes.'][i])
})
lab('descent',[r('Start w',0,6,.6,.2),r('Step size η',0,1.2,.25,.05),r('Steps',1,6,2)],(w,e,n)=>{
 let a=seq(n+1,i=>3+(w-3)*(1-2*e)**i),d=Math.max(3.2,...a.map(x=>Math.abs(x-3)))*1.08
 return plot({x:[3-d,3+d],y:[0,d*d*1.04],xLabel:'Weight w',yLabel:'Loss L = (w − 3)²',h:240,alt:'Gradient steps on a quadratic',body:(X,Y)=>{
  const P=x=>[X(x),Y((x-3)**2)]
  return path(seq(121,i=>P(3-d+i*d/60)),faint,2)+line(X(3),Y(0),X(3),Y(d*d*.1),muted,1,'2 3')+
   a.slice(1).map((x,i)=>arrow(...P(a[i]),...P(x),orange,1.8,7)).join('')+
   a.map((x,i)=>`<circle cx="${P(x)[0]}" cy="${P(x)[1]}" r="${i===n?6.5:4.5}" fill="${i===n?green:i?orange:blue}" stroke="var(--card)" stroke-width="1.5"/>`+txt(P(x)[0],P(x)[1]-11,i,i===n?green:i?orange:blue,11.5,'middle',650)).join('')
 }})+legend(['Start · step 0',blue,'dot'],['Each update',orange],['Final weight',green,'dot'],['Minimum w = 3',muted,'dash'])+
 note(a.map(x=>fmt(x,3)).join(' → ')+' · final loss '+tag(fmt((a[n]-3)**2,4))+'. Each step multiplies signed displacement by 1 − 2η = '+fmt(1-2*e,2)+' and distance by '+fmt(Math.abs(1-2*e),2)+'. Try η above 1.')
})
lab('chain',[r('x',1,5,3),r('w',-2,3,1),r('Target',0,8,4)],(x,w,y)=>{
 let z=x*w+2,g=2*(z-y)
 const val=(cx,cy,t,c=muted)=>`<rect x="${cx-22}" y="${cy-15}" width="44" height="30" rx="8" fill="var(--chip)" stroke="var(--line)"/>`+txt(cx,cy+5,t,c===muted?ink:c,13.5,'middle',650)
 const op=(cx,cy,t,wd=38)=>`<rect x="${cx-wd/2}" y="${cy-19}" width="${wd}" height="38" rx="19" fill="var(--card)" stroke="${ink}" stroke-width="1.5"/>`+txt(cx,cy+5,t,ink,14,'middle',650)
 const lab2=(cx,cy,f,b,anchor='middle')=>txt(cx,cy-8,f,blue,12.5,anchor,650)+txt(cx,cy+19,b,orange,12.5,anchor,650)
 return wide(540,210,
  arrow(62,52,132,88,faint,1.5)+arrow(62,148,132,112,faint,1.5)+arrow(170,100,264,100,faint,1.5)+arrow(285,170,285,122,faint,1.5)+arrow(304,100,382,100,faint,1.5)+arrow(420,170,420,122,faint,1.5)+arrow(456,100,500,100,faint,1.5)+
  val(40,48,'x')+val(40,152,'w')+op(150,100,'×')+op(285,100,'+')+val(285,184,'b')+op(420,100,'(z−y)²',72)+val(420,184,'y')+txt(520,105,'L',ink,15,'middle',700)+
  lab2(96,62,fmt(x),'∂x '+fmt(w*g),'end')+lab2(96,146,fmt(w),'∂w '+fmt(x*g),'end')+lab2(208,100,fmt(x*w),fmt(g))+txt(275,150,'2',blue,12.5,'end',650)+txt(295,150,'∂b '+fmt(g),orange,12.5,'start',650)+
  lab2(338,100,'z = '+fmt(z),'∂z '+fmt(g))+txt(410,150,'y = '+y,blue,12.5,'end',650)+lab2(478,100,fmt((z-y)**2),'1'),'Computation graph with forward values and gradients')+
 legend(['Forward value',blue,'box'],['Gradient ∂L/∂(·), flowing back',orange,'box'])+
 note(`∂L/∂z = 2(z − y) = ${fmt(g)}. The bias gradient is that same ${fmt(g)}. ∂L/∂w = x × ∂L/∂z = ${x} × ${fmt(g)} = ${tag(fmt(x*g))}: the weight gradient also includes the input factor ${x}.`)
})
// Split a rectangle into the parts where g ≥ 0 and g < 0, and find the boundary segment.
function halfPlanes(box,g){
 const keep=s=>{const out=[];box.forEach((p,i)=>{const q=box[(i+1)%4],a=s*g(...p),c=s*g(...q);if(a>=0)out.push(p);if((a>=0)!==(c>=0)){const t=a/(a-c);out.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])}});return out}
 const cut=[];box.forEach((p,i)=>{const q=box[(i+1)%4],a=g(...p),c=g(...q);if((a>=0)!==(c>=0)){const t=a/(a-c);cut.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])}})
 return [keep(1),keep(-1),cut]
}
routes('loop','Phase',[['Initialize','784 pixels→512 ReLU→10 probabilities','Create parameters once. The first biased matrix holds 784 × 512 + 512 values.'],['Train','Next batch→Loss→Gradients→Update→Repeat','Keep labels paired with shuffled examples. The next batch sees the updated weights.',3],['Test','Unseen batch→Fixed model→Argmax→Count correct','Accumulate counts across batches. There is no return path to the optimizer.',2]])
routes('stack','Backend',['TensorFlow','PyTorch','JAX'].map((x,i)=>[x,'Keras model→'+x+'→Tensor kernels→Device',['A tape observes operations. Variables hold state.','A dynamic graph connects tensors. Parameters live in modules.','Transform a pure function. State is an input and an output.'][i]]))
lab('tf',[pick('Input','Unwatched constant|Watched constant|Trainable variable',1),pick('Forward pass','Inside tape|Outside tape')],(i,j)=>flow(['x = 3','y = x²',i&&!j?'dy/dx = 6':'No gradient'],2)+note(i&&!j?'The tape sees the path and returns 2x.':'Missing recording or watch. An absent gradient is different from a derivative equal to zero.'))
lab('torch',[pick('Before step 2','Clear buffers|Keep gradients',1),r('New contribution',-3,3,-.5,.5)],(i,v)=>flow(['.grad = 2',i?'Keep 2':'Clear to 0','Add '+v,'.grad = '+((i?2:0)+v)],3)+note('The optimizer sees the accumulated buffer. Clear each step unless accumulation is intentional.'))
lab('jax',[pick('Key policy','Reuse key|Split key',1)],i=>pair(...[0,1].map(k=>cap('Draw '+(k+1)+' · key '+(i?k:'A'))+board(8,4,(x,y,s,j)=>tile(x,y,s,blue,.12+.88*Math.abs(Math.sin(42*j+17+i*k*23))),20)))+note('Schematic random arrays. '+(i?'Each subkey produces its own reproducible pattern.':'Reusing a key repeats the same operation’s result.')))
// Shape chips for an equation such as x · W + b → y.
const shapes=(...a)=>`<div class="axes">${a.map(x=>typeof x==='string'?`<i>${x}</i>`:`<span style="--c:${x[2]||blue}"><b>${x[0]}</b>${x[1]}</span>`).join('')}</div>`
// One bar with a cutoff tick, for scores compared against a threshold.
const gauge=(label,v,cut,c=blue,display=x=>fmt(x,3))=>`<div class="bars"><div class="on"><span>${label}</span><div class="track"><i style="width:${100*Math.min(1,Math.max(0,v))}%;background:${c}"></i><s class="cut" style="left:${100*cut}%"></s></div><b>${display(v)}</b></div></div>`
lab('dense',[r('Features',2,16,6),r('Units',1,10,4),r('Batch size',1,64,16)],(f,u,b)=>{
 const H=214,y=(i,n)=>26+(H-70)*(i+.5)/n,X0=150,X1=340
 return wide(500,H,
  times(f,i=>times(u,j=>line(X0,y(i,f),X1,y(j,u),'var(--line)',1)))+times(u,j=>line(X0,H-22,X1,y(j,u),orange,1,'3 3'))+
  times(f,i=>dot(X0,y(i,f),Math.min(6.5,80/f),blue))+`<circle cx="${X0}" cy="${H-22}" r="9" fill="var(--card)" stroke="${orange}" stroke-width="1.6"/>`+txt(X0,H-18,'1',orange,11,'middle',700)+
  times(u,j=>`<circle cx="${X1}" cy="${y(j,u)}" r="${Math.min(10,95/u)}" fill="${green}" stroke="var(--card)" stroke-width="1.5"/>`)+
  txt(X0-16,y((f-1)/2,f)+4,f+' inputs',blue,13,'end',650)+txt(X0-16,H-18,'bias',orange,12,'end',650)+txt(X1+18,y((u-1)/2,u)+4,u+' units',green,13,'start',650)+
  txt((X0+X1)/2,12,f+' × '+u+' = '+(f*u)+' weights',muted,12,'middle',600),'Fully connected layer')+
 shapes([`(${b}, ${f})`,'inputs x'],'·',[`(${f}, ${u})`,'kernel W',muted],'+',[`(${u})`,'bias b',orange],'→',[`(${b}, ${u})`,'outputs',green])+
 note(`Every input connects to every unit: ${f} × ${u} weights + ${u} biases = ${tag(f*u+u)} parameters. The batch size ${b} changes the activations, not the parameter count.`)
})
routes('fit','Method',[['compile','Optimizer→Loss→Metrics','Configures learning. No batch has run.'],['fit','Training data→Update weights→Validate→History','One update per ordinary batch. History contains scores over epochs.'],['evaluate','Labeled data→Fixed model→Metric values','Targets are required for supervised scores.'],['predict','Inputs only→Fixed model→Probabilities or values','No labels required. Turn outputs into decisions separately.']],1)
lab('binary',[r('Probability of positive',.01,.99,.7,.01),pick('True label','0 · negative|1 · positive',1)],(p,y)=>{
 const loss=-Math.log(y?p:1-p),xs=seq(99,i=>(i+1)/100)
 return bars(['Negative','Positive'],[1-p,p],1,pct,y)+plot({x:[0,1],y:[0,4.8],xLabel:'Positive-class probability p',yLabel:'Loss',h:220,xf:v=>fmt(v,2),alt:'Binary cross-entropy against predicted probability',body:(X,Y)=>
  line(X(.5),Y(0),X(.5),Y(4.8),muted,1,'3 3')+txt(X(.5)+6,Y(4.5),'threshold 0.5',muted,11,'start')+
  path(xs.map(a=>[X(a),Y(-Math.log(a))]),y?blue:faint,y?2.6:1.5,y?'':'4 4')+path(xs.map(a=>[X(a),Y(-Math.log(1-a))]),y?faint:blue,y?1.5:2.6,y?'4 4':'')+
  line(X(p),Y(0),X(p),Y(loss),orange,1.2,'2 3')+dot(X(p),Y(loss),6,orange)+txt(X(p)+(p>.5?-10:10),Y(loss)-8,fmt(loss,3),orange,12.5,p>.5?'end':'start',650)})+
 legend(['Label 1: −ln p',y?blue:faint,y?'line':'dash'],['Label 0: −ln(1 − p)',y?faint:blue,y?'dash':'line'],['Current loss',orange,'dot'])+
 note(`Prediction ${+(p>=.5)} · ${+(p>=.5)===y?'correct':'wrong'} at 0.5 · loss −ln(${fmt(y?p:1-p)}) = ${tag(fmt(loss,3))}. A confident wrong answer costs far more than a hesitant one.`)
})
lab('soft',[r('First logit',-4,5,2,.25),pick('Target structure','One topic|Several topics')],(x,i)=>{let a=[x,1,0],p=i?a.map(sigmoid):softmax(a);return bars(['News','Sport','Travel'],p,1,pct)+note((i?'Independent sigmoid scores':'Softmax scores')+' sum to '+tag(fmt(sum(p),3))+'. Change only the first logit and watch the other two.')})
lab('regress',[r('Last prediction ($100k)',1,9,6,.25)],v=>{
 let d=[.2,.4,Math.abs(3-v)]
 return bars(['Home A','Home B','Home C'],d,6,x=>'$'+count(Math.round(x*1e5)),-1,undefined,x=>'$'+compact(x*1e5))+note('Absolute errors · MAE '+tag('$'+count(Math.round(sum(d)/3*1e5)))+' · MSE '+fmt(sum(d.map(x=>x*x))/3,3)+' in scaled units². Home C is worth $300,000.')
})
lab('folds',[r('Fold count',3,6,4)],k=>times(k,i=>strip(seq(k,j=>i===j?'Validate':'Train'),[i],orange))+note('Each row is a fresh model. Each column is a fixed subset of the 480 development examples. '+tag(480-480/k)+' train per round, '+480/k+' validate.'))
lab('curves',[r('Epoch',1,20,12),pick('Model','Too small|High capacity|Regularized',1)],(n,m)=>{
 let a=seq(20,i=>.7*Math.exp(-i/4)+[.58,.04,.15][m]),b=a.map((x,i)=>x+.04+[0,.0038,.0007][m]*Math.max(0,i-4)**2),k=b.indexOf(Math.min(...b))
 return chart([['Training',a],['Validation',b]],0,Math.max(...a,...b)*1.08,'Epoch','Loss',n-1)+note(`${['Underfitting · both losses plateau high','Overfitting · the losses diverge','Regularization · the gap grows more slowly'][m]}. Illustrative run · epoch ${n} losses ${fmt(a[n-1],3)} / ${fmt(b[n-1],3)} · best validation at ${tag(k+1)}.`)
})
lab('manifold',[r('Query location',0,100,48),r('Examples',4,24,8)],(x,n)=>{
 const f=u=>Math.sin(u/16),out=x<15||x>85
 return plot({x:[0,100],y:[-1.5,1.7],yt:[],xLabel:'Position along the data manifold',h:210,alt:'Samples along a curved manifold',body:(X,Y,{M,h})=>
  rect(X(15),M.t,X(85)-X(15),h-M.t-M.b,blue,.07)+txt(X(50),M.t+14,'covered by training examples',blue,11.5,'middle',650)+
  path(seq(101,u=>[X(u),Y(f(u))]),'var(--line)',5)+times(n,j=>dot(X(15+70*j/(n-1)),Y(f(15+70*j/(n-1))),4.5))+
  `<circle cx="${X(x)}" cy="${Y(f(x))}" r="8" fill="${orange}" stroke="var(--card)" stroke-width="2"/>`+txt(X(x),Y(f(x))+22,'query',orange,12,x>88?'end':'middle',700)})+
 note('Blue examples span 15 to 85. '+tag(out?'Extrapolation beyond training support':'Interpolation within the observed range',orange)+'. '+(out?'Nothing nearby constrains the model here.':'Nearby examples on the same curve constrain the prediction.'))
})
lab('split',[pick('Split rule','Random images|By patient|By time')],m=>cap('Each letter is a patient. Read across time.')+strip('AABBCCAADDEE'.split(''),[[1,4,10],[2,3,8,9],[8,9,10,11]][m],orange)+note(['Orange validation examples share patient identities with training.','All images of B and D are held out.','The latest observations are held out. Avoid windows that leak targets across the cutoff.'][m]))
routes('diagnose','Observation',[['Tiny batch fails','Inspect pairs→Check loss→Check gradients→Adjust η','First verify that supervision and updates are working at all.'],['Training poor','Pipeline works→Adjust rate→Improve prior→Increase width','Check training loss at each step before adding a penalty.'],['Validation poor','Strong fit→Audit split→Regularize→Recheck','Compare validation under a fixed evaluation protocol.']])
lab('regular',[r('Weight w',-3,3,2,.25),r('Penalty λ',0,1,.2,.05),r('Dropout rate',0,.8,.4,.1)],(w,l,p)=>bars(['L1 penalty','L2 penalty'],[l*Math.abs(w),l*w*w],Math.max(l*w*w,l*Math.abs(w),.01))+cap('One illustrative mask for ten unit activations')+strip(seq(10,i=>(i*7)%10<p*10?'0':fmt(1/(1-p))),seq(10).filter(i=>(i*7)%10>=p*10),green)+note('Inverted dropout rescales survivors by '+fmt(1/(1-p),3)+'. During inference all ten unit inputs pass unchanged.'))

lab('sampling',[r('Line B in training (%)',0,100,10)],p=>bars(['Train · line B','Live · line B'],[p,60],100,x=>x+'%')+note('Illustrative factory mix · '+Math.abs(p-60)+' percentage points apart. Even a matching proportion does not guarantee matching lighting or labels.'))
lab('metrics',[r('Threshold',.05,.95,.5,.05),r('Cost per miss',1,10,5)],(t,c)=>{
 let a=[.93,.89,.77,.72,.63,.58,.51,.46,.42,.39,.33,.24,.17,.12,.07],y=[0,1,3,7,9],tp=y.filter(i=>a[i]>=t).length,n=a.filter(x=>x>=t).length,fp=n-tp,fn=y.length-tp
 const wins=sum(y.map((idx,k)=>a.length-y.length-(idx-k))),pairs=y.length*(a.length-y.length)
 return cap('Sorted by score · D = defective · highlighted = flagged')+strip(a.map((x,i)=>y.includes(i)?'D':'–'),seq(n))+bars(['Precision','Recall'],[n?tp/n:0,tp/y.length],1,(x,i)=>!i&&!n?'—':pct(x),-1,null,percentTick)+note(`TP ${tp} · FP ${fp} · FN ${fn} · cost = ${c} × ${fn} + ${fp} = ${tag(c*fn+fp)}. ROC point (FPR, TPR) = (${fmt(fp/(a.length-y.length))}, ${fmt(tp/y.length)}). Across all thresholds, AUC = ${wins}/${pairs} = ${tag(fmt(wins/pairs))}.`)
})
lab('missing',[pick('New value','Missing|10|14|20')],i=>{let x=[12,10,14,20][i];return cap('Training mean 12 · standard deviation 2')+flow([i?x:'Missing','Fill → '+x,'z = '+(x-12)/2,'Missing bit '+ +!i],2)+note('The stored training constants are fixed. A true measurement of 12 would also give z = 0 but its missing bit would be 0.')})
lab('experiment',[pick('Candidate','Heuristic|Small model|Large model|Regularized',2)],i=>bars(['Training','Validation','Gap'],[[.72,.72,0],[.83,.8,.03],[.99,.78,.21],[.92,.87,.05]][i],1,pct)+note(['Example baseline · compare every model on the same split.','There is useful signal above the baseline.','Highest training accuracy, with a 21-point gap.','Best validation result among these four illustrative candidates.'][i]))
routes('deploy','Where inference runs',[['REST API','Device→Network→Server→Decision','One version to update centrally. Include upload and queue time in latency.'],['On device','Sensor→Local model→Decision','Works offline. Check memory, energy and rollout compatibility.'],['Browser','Download model→Browser runtime→Decision','Can keep inputs local. Test first-load time and device differences.'],['Monitor','Live input→Delayed labels→Slice metrics→Review→Roll back','Keep previous versions and compare on current data before replacing a model.',2]])
routes('api','Task',[['One input, one path','Features→Dense→ReLU→Score','Sequential can express the whole chain.'],['Two inputs','Title + body→Merge features→Shared trunk→Two heads','The Functional API records the merge and both branches explicitly.',2],['Dynamic behavior','Input→Custom call()→Conditional path→Output','A subclass can express control flow. Keep reusable layers on the instance.']],1)
lab('heads',[r('Priority weight',0,3,1,.1),r('Department weight',0,3,.5,.1)],(a,b)=>flow(['Title + body + tags','Shared features','Priority ↗  /  Department ↘'],1)+bars(['Priority','Department'],[.3*a,.8*b],2.4)+note('Weighted losses · '+a+' × 0.3 + '+b+' × 0.8 = '+tag(fmt(.3*a+.8*b))+'. A zero weight removes that head’s loss contribution.'))
lab('subclass',[pick('Layer objects','Shared object|Separate objects')],i=>pair(...['Title','Body'].map((t,k)=>flow([t,'Dense '+(k&&i?'B':'A'),'8 units'],1)))+note('Each input has 16 features. '+tag((i+1)*136+' parameters')+' across the two paths.'))
lab('callbacks',[r('Patience',1,5,2)],p=>{
 let a=[.9,.68,.59,.53,.54,.55,.47,.44,.48,.49,.5,.56,.62],best=0,end=0
 for(let i=1;i<a.length;i++){if(a[i]<a[best])best=i;end=i;if(i-best>=p)break}
 return chart([['Validation loss',a]],.4,1,'Epoch','Loss',end,{band:[best+1,end+1]})+note('Stop at epoch '+(end+1)+' · best seen '+tag('epoch '+(best+1))+' · loss '+a[best]+'. The shaded epochs waited without improvement. Later points would only be seen with more patience.')
})
lab('training',[pick('Call mode','training=True|training=False'),pick('Dense weights','Trainable|Frozen')],(i,j)=>flow(['10 features',i?'Dropout off':'Mask active',j?'Fixed Dense':'Learnable Dense','Prediction'],1)+note((i?'All inputs pass. ':'Activations are randomly masked. ')+(j?'The dense kernel is excluded from optimization.':'The dense kernel can receive an update if an optimizer step is run.')))
routes('custom','Customize',[['Only loss','fit→Forward→Custom loss→Standard update','Supply a loss function if gradients and updates stay standard.',2],['One step','fit→train_step→Metrics→Callbacks','Keep outer loop services and replace the per-batch rule.'],['Full loop','Epoch→Batch→Custom update→Manual logging','You own resets, validation, checkpointing and callbacks.',2],['JAX step','State + data→Stateless call→New state + logs','Return changed non-trainable and metric variables along with weights and optimizer state.']])
// Vision. All patterns are computed locally from small arrays.
const kernels=[[-1,0,1,-1,0,1,-1,0,1],[-1,-1,-1,0,0,0,1,1,1],[0,-1,0,-1,4,-1,0,-1,0]]
const imageValue=(x,y)=>+(x>=3&&x<=5&&y>=1&&y<=4)
const conv=(f,k,x,y)=>sum(k.map((v,i)=>v*f(x+i%3-1,y+Math.floor(i/3)-1)))
lab('kernel',[pick('Detector','Vertical edge|Horizontal edge|Laplacian'),r('Output column',0,4,1),r('Output row',0,4,2)],(k,x,y)=>{
 let src=seq(7,j=>seq(7,i=>imageValue(i,j))),out=seq(5,j=>seq(5,i=>conv(imageValue,kernels[k],i+1,j+1)))
 return row(...[matrix(src,seq(9,i=>x+i%3+(y+Math.floor(i/3))*7)),matrix(seq(3,j=>kernels[k].slice(j*3,j*3+3))),matrix(out,[y*5+x])].map((v,j)=>'<div>'+cap(['Input · 7 × 7','Kernel','Raw map · 5 × 5'][j])+v+'</div>'))+note('Highlighted patch · '+kernels[k].map((v,i)=>v*imageValue(x+i%3,y+Math.floor(i/3))).map(v=>v<0?'('+v+')':v).join(' + ')+' = '+tag(out[y][x])+'. One channel, zero bias, before ReLU.')
})
lab('stride',[r('Input side',5,16,8),r('Kernel',2,5,3),r('Stride',1,3,2),pick('Padding','Valid|Same',1)],(n,k,s,p)=>{
 let m=p?Math.ceil(n/s):Math.floor((n-k)/s)+1,a=p?Math.max(0,(m-1)*s+k-n):0,b=Math.floor(a/2)
 return row(board(n+a,n+a,(x,y,u)=>tile(x,y,u,x<k&&y<k?orange:blue,x<b||y<b||x>=n+b||y>=n+b?.15:.72),Math.min(22,185/(n+a))),'→',board(m,m,(x,y,u)=>tile(x,y,u,x+y?blue:orange,.8),Math.min(22,185/m)))+note(`Faint cells = padding (${b} before, ${a-b} after). First window in orange. floor((${n} + ${a} − ${k}) / ${s}) + 1 = ${tag(m+' per side')}.`)
})
lab('pool',[pick('Operation','Max pool 2 × 2|Flatten|Global average|MNIST comparison')],m=>{
 if(m===3)return flow(['28²','26²','13²','11²','5²','3² × 256','256'],5)+flow(['28²','26²','24²','22² × 256','256'],3)+note('Two pools above, none below. Global averaging gives 256 features either way. Both have 372,234 parameters. The larger last map has '+tag(fmt(484/9,1)+'×')+' as many entries.')
 let a=[[1,2,0,1],[4,0,8,2],[3,6,1,5],[2,3,7,2]],b=[[[4,8],[6,7]],[a.flat()],[[+(sum(a.flat())/16).toFixed(2)]]][m]
 return row(matrix(a,m?[]:[4,6,9,14]),'→',m===1?strip(a.flat()):matrix(b,[],m?70:34))+note(['Outlined cells are the four local maxima. Output is 2 × 2 per channel.','All 16 values remain, in row order.','One mean per channel. Sum 47 divided by 16 = 2.9375.'][m])
})
lab('pipeline',[r('Stage',1,11,1)],v=>{
 const x=[180,178,89,87,43,41,20,18,9,7],d=[3,32,32,64,64,128,128,256,256,512,512,1]
 const shape=k=>k<10?x[k]+'² × '+d[k]:'(B, '+d[k]+')'
 const w=v===11?513:v%2?(9*d[v-1]+1)*d[v]:0,op=v===11?'Dense · sigmoid':v===10?'Global average':v%2?'3 × 3 conv':'2 × 2 max pool'
 const side=k=>Math.round(9+40*Math.sqrt(x[k]/180))
 return `<div class="pipe">${d.map((depth,k)=>{
  const active=k===v-1||k===v
  const block=k<10?cube(side(k),side(k),Math.round(1.6*Math.log2(depth)),shape(k),active?orange:blue,active?1:.5):`<div class="cube vector">${tag(shape(k),active?orange:muted)}${cap(k===10?'Average':'Sigmoid')}</div>`
  return `<div class="pipe-step">${k?`<span class="op ${k===v?'lit':''}">→</span>`:''}${block}</div>`
 }).join('')}</div>`+
 note('Stage '+v+' · '+tag(op,orange)+' · '+(v===10?'(B, 7, 7, 512)':shape(v-1))+' → '+shape(v)+' · '+(v===11?'512 + 1 = ':w?'(9 × '+d[v-1]+' + 1) × '+d[v]+' = ':'')+tag(count(w)+' parameters')+'. '+(v>=10?'B is the batch size. Global averaging removes both spatial axes.':'Per image. Block depth indicates channels.'))
})
const six=['01110','10000','10000','11110','10001','10001','01110']
lab('augment',[pick('Transform','Flip horizontally|Half turn|Shift right',1)],i=>{
 const d=f=>board(7,9,(x,y,s)=>tile(x,y,s,blue,f(x,y)==='1'?.95:.09),16),g=(x,y)=>six[y-1]?.[x-1]
 return row(d(g),'→',d((x,y)=>[g(6-x,y),g(6-x,8-y),g(x-1,y)][i]))+note(['The mirror image is out of distribution for many handwriting tasks.','The 6 resembles a 9. Keeping label 6 could teach the wrong association.','A small translation preserves the 6 as long as strokes stay visible.'][i])
})
lab('transfer',[r('Training epochs',1,25,10),pick('Features','Cache once|Live augmentation',1)],(e,i)=>flow(i?['New view','Frozen Xception','Head']:['Same view','Save features','Head'],1)+bars(['Base passes','Head passes'],[i?e:1,e],e)+note('Full passes over training data. '+(i?'New views require new features.':'Cached features prevent changing the image view.')))
routes('tune','Phase',[['Head only','Frozen base→New head→Update head','First teach the random classifier to use existing features.'],['Adapt upper blocks','Fixed early layers→Upper blocks + head→Small update','Recompile after changing trainability. Keep normalization stable.'],['Evaluate','Best checkpoint→Unseen examples→Compare errors','Compare with the head-only baseline. Inspect per-source changes, not just overall accuracy.']])
lab('blocks',[r('Downsampling blocks',1,5,3)],n=>row(...seq(n+1,i=>{const s=128/2**i,c=16*2**i,z=Math.round(14+72*Math.sqrt(s/128));return (i?'<span class="op">→</span>':'')+cube(z,z,Math.round(2.6*Math.log2(c)),s+'² × '+c,i===n?orange:blue)}))+note('Illustrative hierarchy · resolution halves and width doubles at each block. Final map holds '+tag(count((128/2**n)**2*16*2**n))+' activations.'))
lab('residual',[pick('Main branch','Same shape|Halve and widen|Widen only',1),pick('Shortcut','Identity|Stride 2 projection|Stride 1 projection',1),pick('Projection bias','With bias|No bias')],(a,b,noBias)=>{
 const z=['32² × 32','16² × 64','32² × 64'],ok=a===b,M=148,S=46
 const box=(x,y,w,t,sub,c)=>`<rect x="${x}" y="${y-23}" width="${w}" height="46" rx="9" fill="${c}" fill-opacity=".1" stroke="${c}" stroke-width="1.5"/>`+txt(x+w/2,y-3,t,ink,13,'middle',650)+txt(x+w/2,y+14,sub,muted,11.5)
 return wide(560,196,
  path([[50,M-23],[50,S],[160,S]],blue,1.8)+path([[352,S],[430,S],[430,M-19]],blue,1.8)+arrow(430,M-40,430,M-18,blue,1.8)+
  arrow(94,M,120,M,faint,1.6)+arrow(240,M,262,M,faint,1.6)+arrow(382,M,410,M,faint,1.6)+arrow(450,M,470,M,faint,1.6)+
  box(6,M,88,'Input','32² × 32',muted)+box(122,M,118,a===1?'Conv 3×3, s=2':'Conv 3×3',z[a],orange)+box(264,M,118,'Conv 3×3',z[a],orange)+
  box(162,S,190,['Identity','1×1 conv, stride 2','1×1 conv, stride 1'][b],z[b],blue)+
  `<circle cx="430" cy="${M}" r="18" fill="${ok?green:orange}"/>`+txt(430,M+6,ok?'+':'!',card,19,'middle',700)+
  box(472,M,84,ok?'Output':'Mismatch',ok?z[a]:'cannot add',ok?green:orange)+txt(257,13,'Shortcut',blue,12,'middle',650)+txt(252,M+40,'Residual branch F(x)',orange,12,'middle',650),
  'Residual block with a main branch and a shortcut')+
 note(ok?'Both branches give '+z[a]+', so addition works element by element.'+(b?' The projection adds '+(noBias?'32 × 64 = '+tag('2,048 parameters')+' without bias.':'32 × 64 + 64 = '+tag('2,112 parameters')+' with bias.'):''):'The main branch gives '+z[a]+' but the shortcut gives '+z[b]+'. '+tag('Change the shortcut',orange)+' so its height, width and channels match.')
})
lab('bn',[r('Activation x',-2,8,4),pick('Statistics','Batch (μ 3, σ 2)|Moving (μ 1, σ 1)'),r('Scale γ',0,3,1,.25)],(x,i,g)=>{let z=(x-(i?1:3))/(i?1:2);return flow(['Input '+x,'Normalize '+z,'γ × z + 0.5',fmt(z*g+.5,3)],3)+note('One channel · β = 0.5 · ε omitted for arithmetic. Change statistics while keeping the same input.')})
lab('separable',[r('Input channels',8,128,64,8),r('Output channels',8,256,64,8),r('Kernel',1,7,3,2)],(c,d,k)=>{
 let a=k*k*c*d,b=k*k*c+c*d
 return flow([c+' channels',k+'² × '+c+' depthwise','1² × '+c+' × '+d,d+' channels'],1)+bars(['Standard','Separable'],[a,b],Math.max(a,b),count)+note('Weights only · '+count(k*k*c)+' + '+count(c*d)+' = '+tag(count(b))+' · '+pct(b/a)+' of the standard count. Try a 1 × 1 kernel.')
})
lab('patches',[pick('Patch side','8|16|32',1)],i=>{let s=8*2**i,n=224/s;return row(board(n,n,(x,y,u)=>tile(x,y,u,blue,.12+.8*Math.exp(-((x/n-.6)**2+(y/n-.37)**2)*11)),Math.min(23,196/n)),'→',shape(1,7,n*n+' tokens'))+note(`${n} × ${n} patches · ${s*s*3} input values per patch · ${tag(count(n**4))} attention scores per head, excluding special tokens. Token stack schematic.`)})
const fig=(f,k=0)=>board(12,12,(x,y,s)=>tile(x,y,s,k?orange:blue,.05+.93*Math.min(1,Math.max(0,f(x,y)))),14)
const motif=(x,y)=>+(x>=2&&x<=8&&y>=3&&y<=9)
lab('feature',[pick('Channel','Vertical|Horizontal|Laplacian'),pick('Activation','ReLU|Absolute value')],(i,j)=>{
 let a=(x,y)=>conv(motif,kernels[i],x,y)
 return row(fig(motif),'→',fig((x,y)=>j?Math.abs(a(x,y)):a(x,y),1))+note('Computed responses to a square with a fixed toy kernel. '+(j?'Both edge polarities are visible.':'Negative values vanish. Compare the opposite edge.'))
})
const randomAt=(i,seed=0)=>{let t=Math.sin(i*23.81+seed*5.78)*12924.4;return t-Math.floor(t)}
function ascent(seed,steps,k) {
 let w=(x,y)=>Math.sin((k===1?y:k===2?x+y:x)*1.55),v=(x,y)=>randomAt(12*y+x,seed)*.6+.2
 let target=(x,y)=>v(x,y)+steps*.04*w(x,y),score=f=>sum(seq(144,i=>w(i%12,i/12|0)*f(i%12,i/12|0)))/144
 return row(fig(v),'→',fig(target,1))+note('Toy linear score '+fmt(score(v),3)+' → '+tag(fmt(score(target),3))+'. Add 0.04 × template each step. Pixels clipped for display only.')
}
lab('ascent',[r('Ascent steps',0,16,6),pick('Template','Vertical|Horizontal|Diagonal')],(n,k)=>ascent(1,n,k))
lab('pattern',[r('Noise seed',1,8,3),r('Ascent steps',0,12,8)],(s,n)=>ascent(s,n,2))
let blob=(x,y,c,d)=>Math.exp(-((x-c)**2+(y-d)**2)/7)
lab('cam',[pick('Class','Left object|Right object'),r('Other weight',-1,1,-.4,.1)],(i,w)=>{
 let a=i?w:1,b=i?1:w
 return row(fig((x,y)=>blob(x,y,3,6)),'× '+fmt(a)+' +',fig((x,y)=>blob(x,y,8,4)),'× '+fmt(b)+' →',fig((x,y)=>Math.max(0,a*blob(x,y,3,6)+b*blob(x,y,8,4)),1))+note('Two toy maps with class-specific gradient means. Orange shows the positive part of their weighted sum. Negative contributions can cancel evidence.')
})
const obj=(x,y)=>Math.hypot(x-5,y-5)<=3.4?1:Math.hypot(x-11,y-5)<=3.4?2:0
lab('tasks',[pick('Output','Classification|Detection|Semantic mask|Instance masks|Panoptic',2)],i=>row(board(17,11,(x,y,s)=>{
 let a=obj(x,y),box=x>=2&&x<=14&&y>=2&&y<=8&&(x===2||x===8||x===14||y===2||y===8)
 return tile(x,y,s,i===1&&box?orange:a?i>=3&&a===2?green:blue:i===4?violet:grid,a||i===1&&box?.85:.45)
},17))+note(['Image label · object present. The two disks are the input scene.','Two detection boxes. Their corners include background.','Same-class pixels share a label. The two disks touch.','Different IDs preserve the two instances.','Panoptic · blue and green are separate instances of one object class. Violet marks the ground class across the remaining pixels.'][i]))
lab('trimap',[pick('Representation','Original mask|Sparse targets|Foreground only',1)],i=>row(board(15,9,(x,y,s)=>{let d=Math.hypot(x-7,y-4),a=d<3?0:d<4?2:1;return tile(x,y,s,[blue,muted,orange][a],i===2&&a!==0?.06:.3,i===2?+(a===0):a+1-i)},22))+note(i===2?'Foreground class 0 becomes a binary positive for this metric.':`${tag('Foreground '+(1-i))} · background ${2-i} · ${tag('contour '+(3-i),orange)}. Class IDs have no numerical ordering.`))
lab('decoder',[r('Encoder reductions',1,4,3),r('Decoder expansions',1,4,3)],(e,d)=>{
 let n=Math.ceil(200/2**e),m=n*2**d
 const z=s=>Math.round(12+60*Math.sqrt(Math.min(s,320)/200)),enc=seq(e+1,i=>Math.ceil(200/2**i)),dec=seq(d,i=>n*2**(i+1))
 return row(...enc.map((s,i)=>(i?'<span class="op">↓2</span>':'')+cube(z(s),z(s),i?5+4*i:3,s+'²',blue)),...dec.map((s,i)=>'<span class="op">↑2</span>'+cube(z(s),z(s),i===d-1?3:5+4*(d-1-i),s+'²',i===d-1?(m===200?green:orange):violet)))+
 legend(['Encoder · strided convolutions',blue,'box'],['Decoder · transposed convolutions',violet,'box'],[m===200?'Output matches 200²':'Output size mismatch',m===200?green:orange,'box'])+
 note(m===200?'Spatial sizes match. Output channels now denote classes.':'Output side '+tag(m,orange)+' does not match 200. Check stride, rounding and cropping.')
})
lab('mask',[r('Horizontal shift',-4,4,2),r('Predicted radius',1,5,3)],(d,r)=>{
 let tp=0,fp=0,fn=0,body=board(19,11,(x,y,s)=>{
 let a=Math.hypot(x-9,y-5)<=3,b=Math.hypot(x-9-d,y-5)<=r
 if(a&&b)tp++;else if(a)fn++;else if(b)fp++
 return tile(x,y,s,a&&b?green:a?blue:b?orange:grid,a||b?.9:.54)
 },17)
 return body+row(tag('Overlap '+tp,green),tag('Extra '+fp,orange),tag('Missed '+fn))+note('IoU = '+tp+' / ('+tp+' + '+fp+' + '+fn+') = '+tag(pct(tp/(tp+fp+fn)))+' · pixel accuracy '+pct(1-(fp+fn)/209))
})
lab('prompt',[pick('Prompt','Point on left|Point on right|Box around both')],i=>board(17,11,(x,y,s)=>{
 let a=obj(x,y);return tile(x,y,s,a?blue:grid,a&&(a===i+1||i===2)?.85:.26)+(i<2&&x===5+6*i&&y===5?dot((x+.5)*s,(y+.5)*s,6,orange):i===2&&x===0&&y===0?outline(22,22,245,143,orange):'')
},17)+note('Schematic prompt response. Highlighted pixels are one possible mask. An actual model can return several alternatives.'))
function outline(x,y,w,h,c){return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${c}" stroke-width="2.5"/>`}
routes('detectors','Detector',[['Two-stage','Features→Propose regions→ROI features→Refine boxes','Region-specific refinement follows object proposal.'],['Single-stage','Features→Dense box and class heads→Filter','Every candidate is predicted from shared feature maps.'],['RetinaNet','Backbone→Feature pyramid→Dense heads→Filter','Several resolutions provide different object scales.']])
lab('letter',[r('Original width',200,800,800,100),r('Original height',200,800,400,100),pick('Image transform','Center pad|Center crop')],(w,h,crop=0)=>{
 const m=Math.max(w,h),a=(m-w)/2,b=(m-h)/2,s=180/m
 const label=[a+50,b+50,100,100].map(v=>v/m)
 const original=rect(80+a*s,10+b*s,w*s,h*s,blue,.28)
 const padLabels=a?txt(40,104,'Pad',muted)+txt(300,104,'Pad',muted):b?txt(170,14+b*s/2,'Pad',muted,11)+txt(170,194-b*s/2,'Pad',muted,11):''
 const box=outline(80+label[0]*180,10+label[1]*180,label[2]*180,label[3]*180,orange)
 if(!crop)return svg(340,200,rect(80,10,180,180,grid)+original+box+padLabels,'Padded image and transformed box')+
  note('Blue = original image. Box (50,50,100,100) → ('+label.map(x=>fmt(x,4)).join(', ')+'). Offset before scaling = ('+a+', '+b+'). At 448², xywh = ('+label.map(x=>fmt(x*448,2)).join(', ')+').')
 // The crop keeps the centered square of side min(w,h). Clip the object to that square.
 const side=Math.min(w,h),dx=(w-side)/2,dy=(h-side)/2
 const clip=x=>Math.min(side,Math.max(0,x))/side
 const left=clip(50-dx),top=clip(50-dy),width=clip(150-dx)-left,height=clip(150-dy)-top
 const visible=width*height>0
 const kept=visible?rect(80+180*left,10+180*top,180*width,180*height,green,.75):''
 const result=visible?'Visible xywh = ('+[left,top,width,height].map(x=>fmt(x*448,2)).join(', ')+').':'The entire object was cropped out.'
 return svg(340,200,rect(80,10,180,180,blue,.22)+kept+box,'Center crop with the original padded label overlaid')+
  legend(['Unchanged padded label',orange,'box'],['Visible object',green,'box'])+
  note('The crop keeps x in ['+dx+', '+(dx+side)+') and y in ['+dy+', '+(dy+side)+'). '+result+' '+(w===h?'Both transforms agree on a square.':'This label no longer matches. Pad the image or recompute and filter the boxes.'))
})
// Use hundredths for endpoints so a box ending on a grid line never spills into the next cell.
function gridTargets(x,y,second){
 const boxes=[[Math.round(x*100),Math.round(y*100),10,20]]
 if(second)boxes.push([21,36,8,8])
 const classes=seq(36,()=>0),owners=seq(36,()=>0)
 const centers=boxes.map(([left,top,w,h],k)=>{
  for(let r=Math.floor(top*6/100);r*100<(top+h)*6;r++)
   for(let c=Math.floor(left*6/100);c*100<(left+w)*6;c++)classes[6*r+c]=k+1
  const u=(left+w/2)*6/100,v=(top+h/2)*6/100,c=Math.floor(u),r=Math.floor(v)
  return {r,c,slot:r*6+c,values:[u-c,v-r,w/100,h/100,1]}
 })
 centers.forEach(({slot},k)=>{classes[slot]=owners[slot]=k+1})
 return {boxes,classes,owners,centers}
}
lab('yolo',[r('Left x',0,.9,.2,.01),r('Top y',0,.8,.3,.01),pick('Objects','A only|Add B last')],(x,y,second)=>{
 const {boxes,classes,owners,centers}=gridTargets(x,y,second)
 const gridView=(cells,title)=>cap(title)+svg(224,224,times(6,k=>txt(39+33*k,14,k,muted)+txt(10,43+33*k,k,muted))+
  cells.map((id,k)=>{
   const x=22+33*(k%6),y=22+33*Math.floor(k/6),color=[grid,blue,green][id]
   return rect(x,y,32,32,color,id?.25:.35)+txt(x+16,y+21,['·','A','B'][id],id?ink:muted)
  }).join('')+boxes.map(([x,y,w,h],k)=>outline(22+x*1.98,22+y*1.98,w*1.98,h*1.98,k?green:blue)).join(''),title,'target-grid')
 const a=centers[0],collision=second&&a.slot===centers[1].slot,unowned=classes.filter((id,k)=>id&&!owners[k]).length
 return pair(gridView(classes,'Class · footprint'),gridView(owners,'Box · center only'))+
 note('Zero-based [row, column] · dots are zeros. A center × 6 = ('+fmt(a.c+a.values[0])+', '+fmt(a.r+a.values[1])+'). '+
 centers.map(({r,c,slot,values},k)=>owners[slot]===k+1?tag('Box['+r+', '+c+'] = ['+values.map(v=>fmt(v)).join(', ')+']',k?green:blue):'').filter(Boolean).join(' · ')+'.'+
 (collision?' Collision! B replaces A’s box and center class.':'')+` ${unowned} foreground class ${unowned===1?'cell has':'cells have'} zero occupancy.`)
})
lab('boxloss',[pick('Target','Empty|Occupied',1),r('Raw confidence',-.5,1.5,.6,.05),pick('IoU example','Use slider|Decode offsets'),r('IoU',0,1,.8,.05,state=>!state[2]),r('Local offset gap',0,.9,.3,.05,state=>state[2])],(q,c,mode,v,gap)=>{
 const iou=dx=>Math.max(0,.2-dx)/(.2+dx)
 if(mode)v=iou(gap/6)
 let a=q*.1,b=(q?1:.5)*(c-q*v)**2
 const units=mode?note('Equal widths 0.2 and aligned vertical spans. Divide the local gap by 6 to get '+tag(fmt(gap/6,4))+' in image units. IoU = '+tag(fmt(v,4),green)+'. Mixing units would give '+tag(fmt(iou(gap),4),orange)+'.'):note('The IoU slider sets overlap directly. Select Decode offsets to calculate it from geometry.')
 return units+bars(['Coordinate loss','Confidence loss'],[a,b],Math.max(.12,b),x=>fmt(x,4))+note('Example raw squared coordinate error 0.02 · target confidence '+fmt(q*v)+' · box loss '+tag(fmt(a+b,4))+'. Class loss still applies. The linear head can predict confidence outside [0, 1].')
})
lab('iou',[r('Horizontal offset',0,110,30,5),r('Vertical offset',0,70,10,5),r('Match cutoff',.3,.9,.5,.05)],(x,y,t)=>{
 let a=Math.max(0,100-x)*Math.max(0,60-y),b=12000-a,v=a/b,w=Math.min(460,plotWidth())
 return plot({w,h:Math.round(w*.56),x:[0,240],y:[150,0],xt:[0,40,80,120,160,200,240],yt:[0,50,100,150],xLabel:'x (pixels)',yLabel:'y (pixels)',m:{l:40},alt:'Target and predicted box intersection',body:(X,Y)=>{
  const box=(x0,y0,c,o)=>`<rect x="${X(x0)}" y="${Y(y0)}" width="${X(x0+100)-X(x0)}" height="${Y(y0+60)-Y(y0)}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="2.2"/>`
  return box(20,30,blue,.12)+box(20+x,30+y,orange,.12)+rect(X(20+x),Y(30+y),X(20+100)-X(20+x),Y(30+60)-Y(30+y),green,.55)+
   txt(X(22),Y(30)-6,'truth',blue,12,'start',650)+txt(X(117+x),Y(86+y),'prediction',orange,12,'end',650)
 }})+bars(['Intersection','Union'],[a,b],12000,count,-1,[green,muted])+gauge('IoU vs cutoff',v,t,v>=t?green:orange)+
 note(`${tag('Truth')} and ${tag('prediction',orange)} · IoU = ${count(a)} / ${count(b)} = ${tag(fmt(v,3))}. ${v>=t?'Passes':'Fails'} the ${t} overlap cutoff, assuming same class and a free target.`)
})
lab('pyramid',[r('Object side (px)',8,128,24,8)],d=>row(...[8,16,32].map(s=>'<div>'+cap('Stride '+s)+board(128/s,128/s,(x,y,u)=>tile(x,y,u,x*s<d&&y*s<d?blue:grid),s*.95)+cap(fmt(d/s)+' cells across')+'</div>'))+note('Same 128-pixel image on three feature levels. Blue marks cells touched by a top-left object. A fraction of a cell is difficult to localize.'))

routes('timekind','Goal',[['Forecast','History through t→Model→Value at t+24','Future measured weather cannot enter the model.'],['Classify','Whole activity trace→Encoder→Running or walking','Both directions are available for completed sequences.'],['Detect anomaly','Expected pattern→Compare observation→Flag surprise','A deviation should be judged against normal variation at this time.'],['Detect event','Audio stream→Scan windows→Wake word at t','Locate a known event. It may be common and perfectly normal.']])
lab('window',[r('Hourly observations',12,144,120,6),r('Horizon (hours)',1,48,24),pick('Partition','Training|Validation'),pick('Last window','Input cutoff|Strict label cutoff')],(n,h,part,strict)=>{
 const a=6*(n-1),b=a+6*h,x=24+390*a/b,end=[210225,315337][part],start=end-1-(strict?b:a)
 return wide(438,136,rect(24,47,x-24,35,blue,.12)+line(24,65,414,65,grid,2)+times(n,i=>dot(24+390*6*i/b,65,Math.min(3,130/n),blue))+dot(414,65,5,orange)+txt(24,102,'0',muted)+txt(x,33,'Last '+a,blue,13,x>330?'end':'middle')+txt(414,106,'Target '+b,orange,13,'end')+txt((24+x)/2,127,n+' readings',muted),'Hourly input window and forecast horizon in raw indices')+note(`Delay = 6 × (${n} − 1 + ${h}) = ${tag(b+' raw intervals')} · last observation ${a} + gap ${6*h}.`)+
 note(`Next period starts at ${count(end)}. Last start ${count(start)} → last input ${count(start+a)} → label ${tag(count(start+b),strict?green:orange)}. ${strict?'All targets stay inside this period.':count(6*h)+' labels cross the boundary at unit stride.'}`)
})
lab('forecast',[r('Forecast for tomorrow (°C)',5,25,12)],p=>{let a=[12,14,11,15,17,18,16],b=[...a.slice(0,6),p];return chart([['Observed',a],['Forecast at day 7',b]],5,25,'Day','°C',6)+note('Last observed 18 °C · actual 16 °C · persistence error 2 °C · your absolute error '+tag(Math.abs(p-16)+' °C')+'. Synthetic example.')})
lab('rnn',[r('Recurrent weight',-1,1,.7,.1),r('Time step',1,6,4)],(u,t)=>{
 let x=[1,0,-.4,.3,0,0],h=[0];x.forEach(v=>h.push(Math.tanh(v+h.at(-1)*u)))
 const cx=k=>96+k*80
 return wide(560,200,
  `<circle cx="26" cy="86" r="19" fill="var(--chip)" stroke="var(--line)"/>`+txt(26,91,'0',muted,12.5)+txt(26,128,'h₀',muted,12)+
  times(6,k=>{const on=k===t-1,v=h[k+1],c=v>=0?orange:blue
   return arrow(k?cx(k-1)+23:45,86,cx(k)-25,86,on?ink:faint,on?2:1.5)+(on?txt((k?cx(k-1):26)+40,76,'× '+fmt(u),ink,11.5,'middle',650):'')+
    arrow(cx(k),150,cx(k),110,on?ink:faint,on?2:1.5)+
    `<rect x="${cx(k)-20}" y="152" width="40" height="28" rx="7" fill="var(--chip)" stroke="${on?ink:'var(--line)'}" stroke-width="${on?2:1}"/>`+txt(cx(k),171,fmt(x[k]),ink,12.5,'middle',on?700:400)+
    `<circle cx="${cx(k)}" cy="86" r="23" fill="${c}" fill-opacity="${.1+.55*Math.abs(v)}" stroke="${on?ink:c}" stroke-width="${on?2.4:1.2}"/>`+txt(cx(k),91,fmt(v,2),ink,12.5,'middle',on?700:500)+
    txt(cx(k),46,'t = '+(k+1),on?ink:muted,11.5,'middle',on?700:400)}),
  'Unrolled recurrent network over six steps')+
 legend(['Input xₜ',muted,'box'],['State hₜ > 0',orange,'box'],['State hₜ < 0',blue,'box'])+
 note('h'+['₁','₂','₃','₄','₅','₆'][t-1]+' = tanh('+fmt(x[t-1])+' + '+fmt(u)+' × '+fmt(h[t-1],3)+') ≈ '+tag(fmt(h[t],3))+'. Every arrow to the right reuses the same recurrent weight.')
})
lab('gates',[r('Forget f',0,1,.8,.05),r('Input i',0,1,.5,.05),r('Output o',0,1,.2,.05)],(f,i,o)=>{
 let c=f*2-i*.4,hv=o*Math.tanh(c)
 const node=(x,y,t)=>`<circle cx="${x}" cy="${y}" r="15" fill="var(--card)" stroke="${ink}" stroke-width="1.5"/>`+txt(x,y+5,t,ink,14,'middle',700)
 const gate=(x,y,t,v,c)=>`<rect x="${x-47}" y="${y-19}" width="94" height="38" rx="8" fill="${c}" fill-opacity=".1" stroke="${c}" stroke-width="1.4"/>`+txt(x,y-3,t+' = '+fmt(v,2),ink,12,'middle',650)+rect(x-38,y+6,76,6,grid,1,3)+rect(x-38,y+6,76*v,6,c,1,3)
 return wide(580,236,
  line(20,54,540,54,muted,3)+txt(20,38,'cell c',muted,12,'start',650)+txt(20,76,'old = 2',ink,12.5,'start',650)+
  node(150,54,'×')+arrow(150,126,150,71,blue,1.6)+gate(150,145,'forget f',f,blue)+txt(225,44,fmt(2*f),blue,12.5,'middle',650)+
  node(300,54,'+')+arrow(300,118,300,71,green,1.6)+node(300,133,'×')+arrow(342,133,317,133,green,1.6)+gate(390,133,'input i',i,green)+arrow(300,196,300,150,green,1.6)+
  `<rect x="252" y="196" width="96" height="30" rx="8" fill="var(--chip)" stroke="var(--line)"/>`+txt(300,216,'candidate −0.4',ink,12,'middle',600)+txt(290,108,fmt(-.4*i),green,12.5,'end',650)+
  txt(370,44,'c = '+fmt(c,2),ink,12.5,'middle',700)+
  arrow(470,54,470,82,orange,1.6)+`<rect x="446" y="84" width="48" height="26" rx="13" fill="var(--card)" stroke="${ink}" stroke-width="1.4"/>`+txt(470,102,'tanh',ink,12,'middle',650)+arrow(470,110,470,150,orange,1.6)+
  node(470,167,'×')+gate(470,212,'output o',o,orange)+arrow(470,193,470,184,orange,1.6)+arrow(487,167,524,167,orange,1.8)+txt(530,162,'h',ink,13,'start',700)+txt(530,182,fmt(hv,3),orange,12.5,'start',700),
  'LSTM cell with forget, input and output gates')+
 note('c = '+fmt(f)+' × 2 + '+fmt(i)+' × (−0.4) = '+tag(fmt(c,3))+' · h = '+fmt(o)+' × tanh(c) = '+tag(fmt(hv,3),orange)+'. Close the output gate to hide the stored cell. Close the input gate and set forget to 1 to preserve it unchanged.')
})
lab('birnn',[r('Prediction time',1,8,5),pick('Task','Online at this step|After the full window')],(t,i)=>cap('Forward →')+strip(seq(8,k=>k+1),seq(t))+cap('← Backward')+strip(seq(8,k=>k+1),seq(9-t,k=>k+t-1),i||t===8?green:orange)+note(i||t===8?'All highlighted observations are available at the decision time.':(8-t)+' later observations would leak into an online decision at step '+t+'.'))
lab('token',[pick('Input','Great film!|GREAT film!|Strange film!'),pick('Encoding','Characters|Words|IDs with padding|Handmade IDs',2)],(i,j)=>{
 let s=['Great film!','GREAT film!','Strange film!'][i].toLowerCase().slice(0,-1),a=[s.split('').map(x=>x===' '?'␣':x),s.split(' '),[i===2?1:2,3,0,0],[i===2?0:1,2]][j]
 return strip(a,[0])+note(j===3?'Handmade toy dictionary · unknown 0, great 1, film 2. No padding here.': 'Lowercase and remove punctuation. Toy vocabulary · 0 padding, 1 unknown, 2 great, 3 film. Compare “GREAT” and “Strange”.')
})
lab('bpe',[r('Pair merges',0,5,2)],n=>{
 let data=['low','low','lower','lowest','slow'].map(w=>[...w]),steps=[]
 for(let m=0;m<n;m++){
  let freq={};data.forEach(a=>a.slice(1).forEach((x,i)=>{let p=a[i]+' '+x;freq[p]=(freq[p]||0)+1}))
  let k=Object.keys(freq).sort((a,b)=>freq[b]-freq[a])[0];if(!k)break
  steps.push(k+' ('+freq[k]+')')
  data=data.map(a=>{let b=[];for(let j=0;j<a.length;j++){if(a[j]+' '+a[j+1]===k)b.push(a[j]+a[++j]);else b.push(a[j])}return b})
 }
 return data.map(a=>strip(a,a.flatMap((x,i)=>x.length>1?[i]:[]))).join('')+note('Merged pairs and counts · '+(steps.join(' → ')||'none yet')+'. Ties use first appearance.')
})
lab('bag',[pick('Encoding','Unigrams|Unigrams + bigrams',1)],i=>{
 let v=['cats','chase','dogs','cats chase','chase dogs','dogs chase','chase cats'].slice(0,i?7:3)
 return ['cats chase dogs','dogs chase cats'].map(t=>cap(t)+strip(v,v.flatMap((q,j)=>t.includes(q)?[j]:[]))).join('')+note(i?'Highlighted pairs separate these two examples. Long-range order can still disappear.':'Both binary vectors are identical. No downstream classifier can distinguish these inputs.')
})
lab('sequence',[r('Length',100,1000,600,100),r('Vocabulary',5000,50000,30000,5000),r('Embedding width',32,256,64,32)],(t,v,d)=>bars(['One-hot','Embedding'],[v*t*4/1e6,d*t*4/1e6],v*t*4/1e6,x=>fmt(x,3)+' MB')+note('Dense float32 activations per sample · '+tag(fmt(v/d,1)+'×')+' as many entries in one-hot. Separate from activations, a dense identity used by the one-hot lookup would take '+tag(fmt(4*v*v/1e9,2)+' GB')+' and the embedding table '+tag(fmt(4*v*d/1e6,2)+' MB')+'.'))
lab('embedding',[pick('Token','great|nice|bad|long')],i=>{
 const a=[[.74,.48],[.58,.68],[-.78,.45],[-.28,-.6]],names=['great','nice','bad','long'],cos=(p,q)=>(p[0]*q[0]+p[1]*q[1])/Math.hypot(...p)/Math.hypot(...q),w=Math.min(360,plotWidth()),t=[-1,-.5,0,.5,1]
 return pair(plot({w,h:Math.round(w*.88),x:[-1.05,1.05],y:[-1.05,1.05],xt:t,yt:t,xf:v=>fmt(v,1),yf:v=>fmt(v,1),xLabel:'Dimension 1',yLabel:'Dimension 2',m:{l:38},alt:'Toy 2D token embeddings',
  body:(X,Y)=>a.map((p,j)=>arrow(X(0),Y(0),X(p[0]),Y(p[1]),j===i?orange:blue,j===i?2.6:1.5,8)+txt(X(p[0])+(p[0]>0?9:-9),Y(p[1])+(p[1]>0?-10:15),names[j],j===i?orange:blue,13,j===0?'middle':p[0]>0?'start':'end',650)).join('')}),
  cap('Cosine similarity to “'+names[i]+'”')+dbars(names,a.map(p=>cos(a[i],p)),v=>fmt(v,2),i))+
 note('ID '+(i+2)+' → row ['+a[i].map(v=>fmt(v,2)).join(', ')+']. Toy coordinates. Opposite directions give cosine −1. Antonyms can occur in similar contexts and have similar embeddings.')
})
const words='a very bright small bird crossed the green field'.split(' ')
lab('cbow',[r('Context each side',1,4,4)],k=>strip(words.map((w,j)=>j===4?'?':w),seq(9).filter(j=>j!==4&&Math.abs(j-4)<=k))+flow([2*k+' embeddings','Mean vector','Predict “bird”'],1)+note('Only highlighted words enter the mean. Changing their order leaves that average unchanged. For one possible word out of V, use a V-way softmax.'))
lab('shift',[r('Position',1,5,3)],t=>{
 let a='to be or not to be'.split(' ')
 return cap('Input · accessible prefix')+strip(a.slice(0,-1),seq(t))+cap('Shifted labels · current target')+strip(a.slice(1),[t-1],orange)+note('The distribution after “'+a.slice(0,t).join(' ')+'” is scored against “'+a[t]+'”.')
})
lab('translate',[pick('Mode','Training|Inference'),r('Step',1,4,2)],(i,t)=>{
 let a=['<start>','yo',i?'veo':'amo','gatos','<end>'].map(esc)
 return cap('English encoder')+strip(['I','love','cats'],[0,1,2])+cap('Spanish decoder input')+strip(a.slice(0,t),[t-1])+flow(['Context',i?'Model choice':'True next label',a[t]],2)+note(i?'An illustrative model chooses “veo” at step two. Later steps now read its mistake.':'The previous true target is supplied even if the model would choose a different word.')
})
lab('attention',[r('First query coordinate',-3,3,1,.25),r('Second coordinate',-3,3,2,.25),pick('Mask','All keys|Hide key 3')],(a,b,m)=>{
 let s=[a,b,-a].map(x=>x/Math.sqrt(2)),p=softmax(s.map((v,i)=>i===2&&m?-Infinity:v))
 const K=[[1,0],[0,1],[-1,0]],w=Math.min(330,plotWidth()),t=[-3,-2,-1,0,1,2,3]
 return pair(plot({w,h:Math.round(w*.92),x:[-3.2,3.2],y:[-3.2,3.2],xt:t,yt:t,xLabel:'Dimension 1',yLabel:'Dimension 2',m:{l:30},alt:'Query and key vectors',
  body:(X,Y)=>K.map((k,i)=>arrow(X(0),Y(0),X(k[0]),Y(k[1]),m&&i===2?faint:blue,1.2+5*p[i],7)+txt(X(k[0]*1.35),Y(k[1]*1.35)+4,'K'+(i+1),m&&i===2?faint:blue,12,'middle',650)).join('')+arrow(X(0),Y(0),X(a),Y(b),orange,2.4,9)+txt(X(a)+(a<0?-8:8),Y(b)-8,'q',orange,14,a<0?'end':'start',700)}),
  cap('Softmax weights · arrow width')+bars(['K₁ (1,0)','K₂ (0,1)','K₃ (−1,0)'],p,1,pct,-1,[blue]))+
 note('QKᵀ / √2 = ['+s.map((v,i)=>m&&i===2?'−∞':fmt(v)).join(', ')+'] after masking. Values [2, 8, 4] → weighted sum '+tag(fmt(p[0]*2+p[1]*8+p[2]*4,3))+'. Turn q toward a key to give it more weight.')
})
lab('causal',[pick('Attention','Encoder self|Decoder self|Cross',1),r('Query row',1,5,3)],(i,q)=>{
 const tgt=['The','cat','sat','on','mats'],src=['Le','chat','est','assis','sur','les','tapis'],keys=i===2?src:tgt,n=keys.length,ok=(x,y)=>i!==1||x<=y,s=40,L=60,T=46
 return svg(L+n*s+6,T+5*s+4,
  keys.map((k,x)=>txt(L+(x+.5)*s,T-10,k,muted,12)).join('')+tgt.map((k,y)=>txt(L-10,T+(y+.5)*s+4,k,y===q-1?ink:muted,12,'end',y===q-1?700:400)).join('')+
  txt(L+n*s/2,12,(i===2?'Source keys':'Keys')+' →',muted,11.5,'middle',600)+
  times(5,y=>times(n,x=>{const v=ok(x,y),on=y===q-1;return `<rect x="${L+x*s+1.5}" y="${T+y*s+1.5}" width="${s-3}" height="${s-3}" rx="4" fill="${v?blue:'var(--chip)'}" fill-opacity="${v?on?.85:.3:1}"/>`+(v?'':txt(L+(x+.5)*s,T+(y+.5)*s+5,'×',faint,14))}))+
  `<rect x="${L}" y="${T+(q-1)*s}" width="${n*s}" height="${s}" rx="5" fill="none" stroke="${ink}" stroke-width="2"/>`,'Attention visibility grid with queries as rows')+
 legend(['Visible key',blue,'box'],['Masked (score set to −∞)',faint,'box'])+
 note('Query “'+tgt[q-1]+'” can access '+tag((i===1?q:n)+' of '+n)+' '+(i===2?'source':'sequence')+' positions. Rows are queries. This shows visibility, not attention strength.')
})
routes('bert','Pretraining objective',[['Masked encoder','The [mask] sleeps→Both directions→cat','A bidirectional contextual representation can use “sleeps” to fill the gap.'],['Causal decoder','The cat→Prefix only→sleeps','The next word cannot be consulted until it has been predicted.'],['IMDb transfer','Review + mask→RoBERTa→First token→Sentiment','Reuse the exact preset’s vocabulary and special tokens. The mask here hides padding.',2]])
lab('gpt',[r('Warmup length',100,2000,1000,100),r('Optimizer step',0,2000,500,50)],(w,t)=>{
 const lr=s=>Math.min(1,s/w)
 return plot({x:[0,2000],y:[0,1.08],yt:[0,.25,.5,.75,1],yf:v=>Math.round(v*100)+'%',xLabel:'Optimizer step',yLabel:'Learning rate, share of peak',h:220,alt:'Linear warmup schedule',body:(X,Y,{M,h})=>
  rect(X(0),M.t,X(w)-X(0),h-M.t-M.b,orange,.08)+txt(X(0)+6,M.t+14,'warmup',orange,11.5,'start',650)+path([[X(0),Y(0)],[X(w),Y(1)],[X(2000),Y(1)]],blue,2.6)+
  line(X(t),Y(0),X(t),Y(lr(t)),muted,1,'3 3')+`<circle cx="${X(t)}" cy="${Y(lr(t))}" r="6" fill="${orange}" stroke="var(--card)" stroke-width="2"/>`})+
 note('Step '+t+' · '+tag(pct(lr(t)))+' of peak. Example linear warmup followed by a constant rate. Small early steps protect randomly initialized attention layers.')
})
lab('sample',[r('Temperature',.1,2.5,1,.1),pick('Filter','Top k|Top p'),r('Top k',1,5,4,1,state=>!state[1]),r('Top p',.05,1,.9,.05,state=>state[1])],(t,mode,k,cutoff)=>{
 const logits=[3,2.7,1.8,1,.4].map(x=>x/t),raw=softmax(logits)
 let keep=mode?1:k
 while(mode&&keep<raw.length&&sum(raw.slice(0,keep))<cutoff)keep++
 const p=softmax(logits.map((x,j)=>j<keep?x:-Infinity))
 return bars(['river','road','train','moon','cup'],p,1,pct)+note('Toy next-token logits [3, 2.7, 1.8, 1, 0.4]. Retained '+keep+(keep===1?' token':' tokens')+' with '+tag(pct(sum(raw.slice(0,keep))))+' of the original probability. Bars show renormalized probabilities. Only the selected filter applies.')
})
lab('lora',[r('Rank',1,64,8),pick('Width','128|512|2048',1)],(r,i)=>{
 let d=128*4**i,S=112,k=Math.max(3,Math.round(S*r/d))
 const box=(w,h,c,t,sub)=>`<div class="cube">${svg(w+3,h+3,`<rect x="1.5" y="1.5" width="${w}" height="${h}" rx="3" fill="${c}" fill-opacity=".16" stroke="${c}" stroke-width="1.5"/>`,t)}${cap('<b>'+t+'</b><br>'+sub)}</div>`
 return row(box(S,S,muted,'Frozen W',d+' × '+d),'<span class="op"><b>+</b></span>',box(k,S,orange,'A',d+' × '+r),'<span class="op"><b>×</b></span>',box(S,k,orange,'B',r+' × '+d))+
 bars(['Full tune','Adapter'],[d*d,2*d*r],d*d,count,1)+note('Trainable weights for one square projection · '+tag(pct(2*r/d))+' of full tuning. Schematic shapes. Thin rank dimensions are enlarged for visibility.')
})
routes('rlhf','Training signal',[['Demonstration','Prompt→Example response→Imitate','Supervised training predicts the reference response tokens.'],['Comparison','Prompt→Candidates A and B→Human ranking→Reward fit','A preference gives relative information, not a complete reference answer.',2],['Policy update','Sample answer→Reward − drift cost→Update policy','A proxy can favor verbose or plausible answers even when incorrect.']])
lab('rag',[r('Passages retrieved',1,5,2)],k=>{
 let a=['Old hours','Holidays','New hours','Staff','Map']
 return cap('Illustrative retrieval ranking · the needed evidence is third')+strip(a,seq(k))+flow([k+' passages','Question + evidence','Generate'],1)+note((k<3?'Missing source. The model cannot cite the updated hours from this context.':'Updated hours available. Check which version the answer actually cites.')+' Context cost '+k*140+' tokens at 140 per passage.')
})
lab('budget',[r('Independent attempts',1,10,3),r('Success per attempt',.1,.9,.4,.1)],(n,p)=>chart([['At least one success',seq(10,k=>1-(1-p)**(k+1))],['A single attempt',seq(10,()=>p)]],0,1,'Attempts n','Chance of success',n-1,{dash:['','5 4'],colors:[blue,faint],yf:v=>Math.round(v*100)+'%',fmt:pct})+
 note('Idealized chance of any success = 1 − (1 − p)ⁿ = '+tag(pct(1-(1-p)**n))+'. It costs '+n+' runs. Correlated errors and imperfect selection make this optimistic for the returned answer.'))
lab('latent',[r('Latent width',-1,1,.25,.05),r('Latent slant',-1,1,.2,.05)],(a,b)=>{
 const w=Math.min(320,plotWidth()),t=[-1,-.5,0,.5,1],shape=(cx,cy,p,q,k,c,sw)=>`<ellipse transform="translate(${cx} ${cy}) scale(${k}) skewX(${q*28})" rx="${30+p*17}" ry="52" fill="none" stroke="${c}" stroke-width="${sw/k}"/>`
 return row(plot({w,h:w,x:[-1.25,1.25],y:[-1.25,1.25],xt:t,yt:t,xf:v=>fmt(v,1),yf:v=>fmt(v,1),xLabel:'z₁ (width)',yLabel:'z₂ (slant)',m:{l:36},alt:'Latent grid of decoded shapes',body:(X,Y)=>
  t.map(p=>t.map(q=>shape(X(p),Y(q),p,q,.17,faint,1.2)).join('')).join('')+shape(X(a),Y(b),a,b,.17,orange,2.4)+`<circle cx="${X(a)}" cy="${Y(b)}" r="3.5" fill="${orange}"/>`}),
  '<span class="op"><b>decode</b>→</span>',`<div>${svg(150,150,shape(75,75,a,b,1,blue,10),'Synthetic decoded ellipse')}${cap('Decoded output')}</div>`)+
 note('Each faint shape is what the decoder draws at that grid point. Moving the orange point changes width along z₁ and slant along z₂. A hand-written decoder: learned latent axes need not be this independent.')
})
lab('vae',[r('Mean μ',-2,2,.5,.1),r('Log variance',-3,2,-1,.1),r('Noise ε',-2,2,1,.1)],(m,l,e)=>{
 let s=Math.exp(l/2),z=m+s*e,pdf=(x,mu,sd)=>Math.exp(-.5*((x-mu)/sd)**2)/(sd*Math.sqrt(2*Math.PI)),lo=Math.min(-5,z-.6),hi=Math.max(5,z+.6),top=Math.max(.45,pdf(m,m,s))*1.12
 const xs=seq(241,k=>lo+k*(hi-lo)/240)
 return plot({x:[lo,hi],y:[0,top],yt:[],xLabel:'Latent value z',yLabel:'Density',h:230,alt:'Encoder distribution with a sampled latent value',body:(X,Y,{M,h})=>
  rect(X(m-s),M.t,X(m+s)-X(m-s),h-M.t-M.b,blue,.07)+path(xs.map(x=>[X(x),Y(pdf(x,0,1))]),faint,1.8,'5 4')+
  area([[X(lo),Y(0)],...xs.map(x=>[X(x),Y(pdf(x,m,s))]),[X(hi),Y(0)]],blue,.13)+path(xs.map(x=>[X(x),Y(pdf(x,m,s))]),blue,2.4)+
  line(X(m),Y(0),X(m),Y(pdf(m,m,s)),blue,1,'3 3')+line(X(z),Y(0),X(z),Y(pdf(z,m,s)),orange,1.6)+`<circle cx="${X(z)}" cy="${Y(0)}" r="6" fill="${orange}" stroke="var(--card)" stroke-width="2"/>`+txt(X(z),Y(0)-12,'z',orange,13,'middle',700)})+
 legend(['q(z | x) = N(μ, σ²)',blue],['Prior N(0, 1)',faint,'dash'],['μ ± σ',blue,'box'],['Sample z = μ + σε',orange,'dot'])+
 note('σ = '+fmt(s,3)+' · sample z = '+tag(fmt(z,3),orange)+' · KL to unit normal = '+fmt(.5*(m*m+Math.exp(l)-1-l),3)+'. The KL term pulls the blue curve toward the dashed prior.')
})
lab('unet',[pick('Highlight skip','Full resolution|Half resolution|Bottleneck')],i=>wide(420,175,times(2,j=>line(68+66*j,26+55*j,352-66*j,26+55*j,j===i?orange:grid,2,'5 4'))+path([[68,26],[134,81],[210,136],[286,81],[352,26]],blue)+times(5,j=>{let k=Math.min(j,4-j),x=[68,134,210,286,352][j];return rect(x-28,11+55*k,56,30,k===i?orange:blue,1,5)+txt(x,31+55*k,64/2**k+'²','var(--card)',13)})+txt(210,168,'Context',muted),'U-shaped downsampling and upsampling path')+note(['Full-resolution features restore fine boundaries.','Half-resolution features bridge intermediate stages.','The bottleneck summarizes a wide region. Dashed lines bypass it.'][i]))
lab('noise',[r('Diffusion time',0,1,.55,.01)],t=>{
 let a=Math.acos(.95)+t*(Math.acos(.02)-Math.acos(.95)),s=Math.cos(a),n=Math.sin(a)
 return row(fig(motif),'→',fig((x,y)=>.5+s*(motif(x,y)-.5)+n*(randomAt(12*y+x)-.5)))+bars(['Signal²','Noise²'],[s*s,n*n],1,pct)+note('α = '+fmt(s,3)+' · σ = '+fmt(n,3)+' · α² + σ² = 1. Fixed bounded display noise illustrates the schedule. Training uses Gaussian noise.')
})
lab('reverse',[r('Signal α',.05,.95,.6,.05),r('Noise prediction',0,1,.5,.05)],(a,v)=>{
 let n=Math.sqrt(1-a*a),z=(1-v*n)/a
 return flow(['Noisy value 1','Subtract '+fmt(v*n,3),'Divide by '+a,'Estimate '+fmt(z,3)],3)+note('If true noise is 0.5, clean estimate error is '+tag(fmt(Math.abs(v-.5)*n/a,3))+'. Move the prediction off 0.5, then decrease signal.')
})
lab('slerp',[r('Blend',0,1,.5,.05)],t=>{
 const w=Math.min(330,plotWidth()),s=[Math.cos(t*Math.PI/2),Math.sin(t*Math.PI/2)],l=[1-t,t],k=[0,.5,1]
 return row(plot({w,h:w,x:[-.12,1.18],y:[-.12,1.18],xt:k,yt:k,xf:v=>fmt(v,1),yf:v=>fmt(v,1),xLabel:'Dimension 1',yLabel:'Dimension 2',m:{l:36},alt:'Arc and straight interpolation',body:(X,Y)=>
  path(seq(46,i=>[X(Math.cos(i*Math.PI/90)),Y(Math.sin(i*Math.PI/90))]),blue,2.2)+line(X(1),Y(0),X(0),Y(1),orange,2.2)+
  arrow(X(0),Y(0),X(s[0]),Y(s[1]),blue,1.6,7,'4 3')+arrow(X(0),Y(0),X(l[0]),Y(l[1]),orange,1.6,7,'4 3')+
  `<circle cx="${X(s[0])}" cy="${Y(s[1])}" r="6.5" fill="${blue}" stroke="var(--card)" stroke-width="2"/><circle cx="${X(l[0])}" cy="${Y(l[1])}" r="6.5" fill="${orange}" stroke="var(--card)" stroke-width="2"/>`+
  txt(X(1)+4,Y(0)-10,'A',ink,13,'start',700)+txt(X(0)+10,Y(1)+4,'B',ink,13,'start',700)}),
  `<div>${gauge('Spherical norm',1,1,blue,v=>fmt(v,3))}${gauge('Linear norm',Math.hypot(...l),1,orange,v=>fmt(v,3))}</div>`)+
 note('A and B are perpendicular unit vectors. The arc keeps norm 1; the straight segment dips to '+tag(fmt(Math.hypot(...l),3),orange)+' at this blend, so a linear mix of Gaussian latents looks atypically small.')
})
lab('search',[r('Widths',2,8,4),r('Learning rates',2,6,3),r('Trials available',1,18,6)],(w,l,n)=>{
 let a=seq(w*l).sort((i,j)=>randomAt(i)-randomAt(j)).slice(0,n),s=38,L=70,T=34
 return svg(L+w*s+4,T+l*s+4,
  seq(w,x=>txt(L+(x+.5)*s,T-10,16*2**x,muted,11.5)).join('')+seq(l,y=>txt(L-10,T+(y+.5)*s+4,'10'+`<tspan dy="-5" font-size="9">−${y+1}</tspan>`,muted,12,'end')).join('')+
  txt(L+w*s/2,11,'Width →',muted,11.5,'middle',600)+txt(L-10,T-10,'Rate ↓',muted,11.5,'end',600)+
  times(w*l,i=>{const x=i%w,y=i/w|0,on=a.includes(i);return `<rect x="${L+x*s+2}" y="${T+y*s+2}" width="${s-4}" height="${s-4}" rx="5" fill="${on?blue:'var(--chip)'}" fill-opacity="${on?.8:1}"/>`+(on?txt(L+(x+.5)*s,T+(y+.5)*s+4,a.indexOf(i)+1,card,12,'middle',700):'')}),'Grid of hyperparameter configurations')+
 note('Numbers show trial order. A sample without replacement checks '+tag(a.length+' / '+w*l)+' configurations. A full grid grows multiplicatively with each new hyperparameter.')
})
lab('ensemble',[r('Weight on A',0,1,.75,.05),r('B probability',.05,.95,.3,.05)],(w,b)=>bars(['Model A','Model B','Weighted mean'],[.9,b,.9*w+b*(1-w)],1,pct)+note('Same class, same example. Check error correlation across many held-out examples before deciding to ensemble.'))
lab('parallel',[pick('Strategy','Data parallel|Model parallel|Hybrid',2)],i=>{
 let n=[4,1,2][i],k=4/n
 return times(n,j=>cap('Batch '+(j+1)+' · 32 examples')+strip(seq(k,v=>k===1?'Whole model':'Part '+(v+1)),seq(k),colors[j]))+note('Four devices · global batch '+tag(32*n)+' · each device holds '+pct(1/k)+' of weights in this even-sharding example.')
})
lab('mesh',[pick('Data replicas','1|2|4|8',1)],i=>{
 let d=2**i,k=8/d
 return board(k,d,(x,y,s)=>tile(x,y,s,colors[x%4],.32,'S'+(x+1)),43)+note(`Each row sees different examples. Repeated shard labels share weights. ${d} × ${k} mesh · ${tag(1024/k)} of 1,024 columns per device.`)
})
lab('fuse',[r('Steps per execution',1,16,8)],s=>board(16,4,(x,y,u,i)=>tile(x,y,u,colors[Math.floor(i/s)%4],.86),18)+note('64 training steps, grouped by color · '+tag(Math.ceil(64/s)+' host calls')+' · still 64 optimizer updates. Read row by row.'))
lab('precision',[pick('Format','float32|float16|bfloat16|float8 E4M3',1)],i=>{
 let a=[8,5,8,4][i],b=[23,10,7,3][i],n=1+a+b,s=Math.min(22,560/n)
 return board(n,1,(x,y,u)=>tile(x,y,u,x===0?green:x<=a?blue:orange,.85),s)+
 `<div class="bitgroups" style="max-width:${n*s}px"><span style="--c:${green};flex:1">sign</span><span style="--c:${blue};flex:${a}">${a} exponent</span><span style="--c:${orange};flex:${b}">${b} fraction</span></div>`+
 bars(['float32','This format'],[32,n],32,v=>v+' bits',1)+
 note('Raw storage for one million values · '+tag((1+a+b)/8+' MB')+'. Exponent bits set the range. Fraction bits set the resolution, which is why bfloat16 keeps float32’s range but not its precision.')
})
lab('quant',[r('Weight',-1,1,.36,.01),r('Largest magnitude',1,80,12.7,.1)],(w,m)=>{
 let s=m/127,q=Math.round(w/s),v=q*s
 return flow([w,'÷ '+fmt(s,4),'int8 '+q,'× scale → '+fmt(v,4)],2)+note('Absolute error '+tag(fmt(Math.abs(w-v),4))+'. Increase the outlier magnitude to make the rounding grid coarser.')
})
routes('robust','Test variation',[['Original','2 red + 3 blue→Count all→5','Establish a baseline with a clear answer.'],['Distractor','2 red + 3 blue, on Monday→Count all→5','Irrelevant wording should preserve the answer.'],['Changed rule','2 red + 3 blue→Count only red→2','The correct output must change even though the story is familiar.']])
lab('novel',[r('New examples',1,20,4)],n=>{
 let a=seq(20,i=>.9-.69*Math.exp(-i/3)),b=seq(20,i=>.9-.69*Math.exp(-i/8))
 return chart([['Learner A',a],['Learner B',b]],0,1,'New examples','Accuracy',n-1)+note('Illustrative learning curves · '+pct(a[n-1])+' vs '+pct(b[n-1])+'. Same starting accuracy and asymptote, different speed of adaptation.')
})
const glyphs=['▲','●','■','◆']
lab('compose',[pick('Order','Reverse then remove last|Remove last then reverse')],i=>flow(['▲ ● ■ ◆',i?'▲ ● ■':'◆ ■ ● ▲',i?'■ ● ▲':'◆ ■ ●'],2)+note('The same two primitives yield different results. The order is part of the rule.'))
const pixels=a=>board(a.length,1,(x,y,s)=>tile(x,y,s,[grid,blue,orange,green,violet][a[x]]),28)
lab('arc',[pick('Hypothesis','Reverse|Rotate left|Swap first two',1)],i=>{
 let a=[[1,0,2],[3,3,1],[1,2,3,4]],f=v=>[[...v].reverse(),[...v.slice(1),v[0]],[v[1],v[0],...v.slice(2)]][i]
 return cap('Demonstrations · desired output on the right')+a.slice(0,2).map(v=>row(pixels(v),'→',pixels([...v].reverse()),f(v).join()==[...v].reverse().join()?tag('Fits',green):tag('Fails',orange))).join('')+cap('Candidate output on a new input')+row(pixels(a[2]),'→',pixels(f(a[2])))+note('Test every pair. The simplest consistent choice here reverses each row. Other hypotheses outside this menu may fit too.')
})
lab('analogy',[pick('Domain','Shapes|Digits|Words')],i=>{let a=[glyphs,['1','7','4','2'],['fast','cars','pass','by']][i];return strip(a,[0,3])+cap('Swap outer positions ↓')+strip([a[3],a[1],a[2],a[0]],[0,3],green)+note('The operation depends on positions. Its definition transfers even when the elements change.')})
lab('synthesis',[r('Primitives',2,12,5),r('Program length',1,8,4)],(a,b)=>flow(seq(b,()=>a+' choices'))+note('Exactly '+b+' operations with repetition and no constraints · '+a+'<sup>'+b+'</sup> = '+tag(count(a**b))+' candidates. A learned ranking changes which are tried first.'))
routes('overview','Explain to',[['A client','Examples→Prediction→Mistake→Adjustment','A separate batch of unfamiliar examples tests whether the adjustment helped.'],['An engineer','X→fθ(X)→Loss→∇θL→Optimizer','Gradients describe local sensitivity. The optimizer updates θ. Compare on a held-out set.',3],['An examiner','Define→Explain mechanism→Work example→State limit','Give a clear claim and its conditions. Use one numerical or shape check to support it.',2]])
routes('workflow','Client needs',[['Reject flawed images','Image→Classification→Sigmoid→Threshold','Measure missed defects and false alarms at the chosen operating point.'],['Locate defects','Image→Detection→Boxes + scores→Match','Measure precision and recall with a declared localization threshold.'],['Measure damage area','Image→Segmentation→Mask→Area fraction','Measure foreground IoU and area error. A box includes undamaged pixels.']])
routes('choose','Data structure',[['Fixed feature table','Features→Dense layers→Scalar or logits','Compare to a linear or tree baseline. Scale inputs using training statistics.'],['Local image texture','Image→ConvNet→Spatial features→Head','Weight sharing exploits repeated local patterns. Preserve spatial axes for masks.'],['Streaming sensor','New sample + state→GRU or LSTM→Next state','A compact state can be updated causally as each measurement arrives.'],['Full review','Tokens + positions→Encoder attention→Pool→Score','Distant tokens can interact directly. Compare accuracy, length cost and a bag baseline.'],['Generate text','Prefix→Causal decoder→Next-token distribution→Append','Sample repeatedly. Compare held-out token loss and human judgments.'],['Generate images','Noise + condition→Denoiser→Reverse steps→Image','Compare fidelity, diversity and cost at a fixed number of samples.']])
lab('risk',[r('p95 budget (ms)',10,40,20)],t=>bars(['A · 94%','B · 93%'],[27,18],40,x=>x+' ms '+(x<=t?'✓':'×'))+note(t<18?'Neither fits the latency requirement.':t<27?'Only B meets latency. Check its error costs.':'Both fit. Test the stability and value of the extra accuracy.'))
lab('practice',[pick('What changed?','Method only|More training steps|Method and more steps')],i=>pair(...['Reference','Candidate'].map((x,j)=>cap(x)+flow([j&&i!==1?'New method':'Baseline',j&&i!==0?'20 epochs':'10 epochs','Same holdout'],1)))+note(['One change. Repeat across seeds before drawing conclusions.','This tests the training budget under the same method.','Two things changed. Add a matched-budget control to isolate the method.'][i]))

lab('affine',[r('Rotation (degrees)',0,180,90,15),r('Right shift',0,3,2)],(d,s)=>{
 const a=d*Math.PI/180,R=([x,y],t=a)=>[x*Math.cos(t)-y*Math.sin(t),x*Math.sin(t)+y*Math.cos(t)]
 const p0=[1,2],u=R(p0),b=[u[0]+s,u[1]],q=[1+s,2],v=R(q),w=Math.min(400,plotWidth()),pt=p=>'('+p.map(x=>fmt(x,2)).join(', ')+')'
 const arc=p=>seq(31,k=>R(p,a*k/30)),ax=seq(11,i=>i-5),even=v=>v%2?'':compact(v)
 return plot({w,h:Math.round(w*.92),x:[-5,5],y:[-5,5],xt:ax,yt:ax,xf:even,yf:even,xLabel:'x',yLabel:'y',m:{l:30},alt:'Two orders of rotation and translation',body:(X,Y)=>{
  const P=p=>[X(p[0]),Y(p[1])]
  return path(arc(p0).map(P),blue,2,'5 4')+arrow(...P(u),...P(b),blue,2.2)+arrow(...P(p0),...P(q),orange,2.2)+path(arc(q).map(P),orange,2,'5 4')+
   dot(...P([0,0]),3,muted)+dot(...P(p0),5,ink)+txt(P(p0)[0]-9,P(p0)[1]-9,'start (1, 2)',ink,11.5,'end',600)+
   `<circle cx="${P(b)[0]}" cy="${P(b)[1]}" r="7" fill="${blue}" stroke="var(--card)" stroke-width="2"/><circle cx="${P(v)[0]}" cy="${P(v)[1]}" r="7" fill="${orange}" stroke="var(--card)" stroke-width="2"/>`
 }})+legend(['Rotate, then shift → '+pt(b),blue],['Shift, then rotate → '+pt(v),orange])+
 note('Rotation turns about the origin (dashed arcs). Shifts are the straight arrows. '+(d===0||s===0?'With no rotation or no shift both orders land on the same point':'Order matters here. The two endpoints are '+tag(fmt(Math.hypot(b[0]-v[0],b[1]-v[1]),2)+' apart'))+'.')
})
lab('momentum',[r('Momentum β',0,.95,.8,.05),pick('Gradient sequence','Consistent|Alternating|Reversal')],(m,i)=>{
 let g=seq(10,j=>i===0?1:i===1?(-1)**j:j<5?1:-1),v=0,vs=g.map(x=>v=m*v-.1*x)
 return chart([['Plain SGD change',g.map(x=>-.1*x)],['Momentum change',vs]],null,null,'Update','Change in w',-1,{fmt:v=>fmt(v,4)})+note('Step size 0.1 and initial velocity 0. The tenth update moves w by '+tag(fmt(v,4))+'. Compare alternating signs and a sudden reversal.')
})
lab('linear',[r('Weight on x',-2,2,-.4,.1),r('Bias',-2,2,.5,.1)],(w,b)=>{
 let pts=seq(52,i=>[randomAt(i)*4-2,randomAt(i,1)*2-1+(i<26?.87:-.87),i<26]),correct=pts.filter(([x,y,c])=>(w*x+y+b>=.5)===c).length
 const [up,down,cut]=halfPlanes([[-2.3,-2.3],[2.3,-2.3],[2.3,2.3],[-2.3,2.3]],(x,y)=>w*x+y+b-.5)
 return plot({x:[-2.3,2.3],y:[-2.3,2.3],xLabel:'Feature x',yLabel:'Feature y',h:270,alt:'Decision boundary for two point clouds',body:(X,Y)=>{
  const P=p=>[X(p[0]),Y(p[1])]
  return area(up.map(P),blue,.09)+area(down.map(P),orange,.09)+(cut.length===2?line(...P(cut[0]),...P(cut[1]),ink,2.2):'')+
   pts.map(([x,y,c])=>{const ok=(w*x+y+b>=.5)===c;return ok?dot(X(x),Y(y),4,c?blue:orange):`<circle cx="${X(x)}" cy="${Y(y)}" r="4.5" fill="var(--card)" stroke="${c?blue:orange}" stroke-width="2.2"/>`}).join('')
 }})+legend(['Blue class',blue,'dot'],['Orange class',orange,'dot'],['Boundary',ink],['Hollow = misclassified',muted,'dot'])+
 note('Shaded blue: predicted blue (w·x + y + b ≥ 0.5). Boundary y = 0.5 − ('+fmt(b)+') − ('+fmt(w)+')x · '+tag(correct+'/52 correct')+' on these toy points.')
})
lab('activation',[pick('Function','Sigmoid|Tanh|ReLU'),r('Input x',-5,5,1,.1)],(i,x)=>{
 const f=[sigmoid,Math.tanh,v=>Math.max(0,v)][i],df=[v=>sigmoid(v)*(1-sigmoid(v)),v=>1-Math.tanh(v)**2,v=>v>0?1:0][i],dy=df(x),yr=[[-.2,1.2],[-1.25,1.25],[-.6,5.2]][i]
 const kink=i===2&&x===0,span=Math.min(1.3,(yr[1]-yr[0])*.28/Math.max(dy,.05)),xs=seq(201,k=>-5+k/20)
 return plot({x:[-5,5],y:yr,xLabel:'Input x',yLabel:'Output and slope',h:240,alt:'Activation at the selected input',body:(X,Y)=>{
  // End the tangent at the plot limits, including near either end of the slider.
  const low=Math.max(-span,-5-x,dy?(yr[0]-f(x))/dy:-span)
  const high=Math.min(span,5-x,dy?(yr[1]-f(x))/dy:span)
  const tan=d=>[X(x+d),Y(f(x)+dy*d)]
  const slope=i===2?line(X(-5),Y(0),X(0)-3,Y(0),green,1.8,'5 4')+line(X(0)+3,Y(1),X(5),Y(1),green,1.8,'5 4'):path(xs.map(a=>[X(a),Y(df(a))]),green,1.8,'5 4')
  return path(xs.map(a=>[X(a),Y(f(a))]),blue,2.6)+slope+(kink?'':line(...tan(low),...tan(high),orange,1.8))+
   line(X(x),Y(0),X(x),Y(f(x)),muted,1,'2 3')+dot(X(x),Y(f(x)),6,orange)
 }})+legend([['σ(x)','tanh(x)','ReLU(x)'][i],blue],['Slope f′(x)',green,'dash'],[kink?'Kink · no tangent':'Tangent at x',orange,kink?'dot':'line'])+
 note('Output '+fmt(f(x),4)+' · local slope '+tag(i===2&&x===0?'no derivative at zero':fmt(dy,4))+'. '+['The sigmoid slope never exceeds 0.25, so repeated sigmoid factors can shrink gradients.','Tanh is centered on zero and its slope peaks at 1.','ReLU has slope 1 above zero and 0 below. At zero, software can choose a subgradient such as 0.'][i])
})
lab('field',[pick('Layers','3 × 3 conv|Two 3 × 3 convs|Conv → pool → conv|Three 3 × 3 convs',2),r('Output column',0,4,2)],(i,x)=>{
 let d=[3,5,8,7][i],j=i===2?2:1,a=x*j
 return row(board(16,16,(h,v,s)=>tile(h,v,s,h>=a&&h<a+d&&v>=4&&v<4+d?orange:blue,h>=a&&h<a+d&&v>=4&&v<4+d?.84:.12),13),'<div>'+cap('Receptive field')+tag(d+' × '+d,orange)+cap('Jump')+tag(j+' px')+'</div>')+note('Orange input pixels can affect the selected output. Move one column and track how far the window travels. No padding in this example.')
})
lab('catruns',[pick('Readout','Test accuracy|Test error')],i=>{
 let a=[.787,.869,.984,.982,.983]
 return bars(['Scratch','Augment','Cached','Online','Final run'],a.map(x=>i?1-x:x),i?.25:1,pct)+note('Chapter 8 tutorial · printed scores rounded to three decimals. '+(i?'Error = 1 − accuracy. The small gaps between transfer runs need repeat trials.':'Compare the same task only. Check trainable flags before interpreting the final run.'))
})
lab('vanish',[r('Local derivative',.1,1.3,.8,.05),r('Layers',1,40,10)],(a,n)=>{
 let b=Math.log10(a)*n,prec=x=>x<.001?x.toExponential(2):fmt(x,4)
 return chart([['Plain stack · × '+a+' per layer',seq(n+1,j=>Math.log10(a)*j)],['Identity path · × 1',seq(n+1,()=>0)]],Math.min(-1,Math.floor(b)),Math.max(1,Math.ceil(b)),'Layers travelled back','Gradient magnitude (log scale)',n,{yt:ticks(Math.min(-1,Math.floor(b)),Math.max(1,Math.ceil(b)),5).filter(Number.isInteger),x0:0,dash:['','5 4'],colors:[blue,green],yf:pow10,fmt:v=>prec(10**v)})+
 note('Gradient after '+n+' multiplications = '+a+'<sup>'+n+'</sup> = '+tag(prec(a**n))+'. The dashed line is a residual identity path, which keeps magnitude 1.')
})
lab('xception',[r('Block',1,5,3)],k=>{
 let a=[176,88,44,22,11,6],d=[32,32,64,128,256,512]
 return cap('Main branch')+flow([a[k-1]+'² × '+d[k-1],'Two separable layers','Pool → '+a[k]+'² × '+d[k]],2)+cap('Shortcut')+flow([a[k-1]+'² × '+d[k-1],'1 × 1 stride 2',a[k]+'² × '+d[k]],2)+note('Add matching branches. Projection weights = '+d[k-1]+' × '+d[k]+' = '+tag(count(d[k-1]*d[k]))+'. Tutorial run on page 8 reports 88.05% test accuracy.')
})
lab('camcalc',[r('Channel B mean',-1,1,-.5,.25),pick('After summing','With ReLU|Before ReLU')],(b,k)=>{
 let a=[[1,0],[3,2]],v=[[4,2],[0,2]],z=a.map((r,i)=>r.map((x,j)=>k?x+b*v[i][j]:Math.max(0,x+b*v[i][j])))
 return row(matrix(a),'× 1 +',matrix(v),'× '+fmt(b)+' →',matrix(z))+note('Left and middle are activation maps. Top left = 1 + 4 × ('+fmt(b)+') = '+fmt(1+4*b)+'. '+(k?'Negative sums are visible.':'ReLU clips negative sums to zero.'))
})
lab('transpose',[r('Kernel width',2,5,3),r('Stride',1,2,2)],(k,s)=>{
 let m=3*s+k,out=seq(m,()=>0)
 return times(4,i=>board(m,1,(j,y,u)=>{let hot=j>=i*s&&j<i*s+k;out[j]+=+hot;return tile(j,y,u,hot?colors[i]:grid,hot?.37:.14,hot?'1':'')},27))+cap('Column sums')+board(m,1,(j,y,u)=>tile(j,y,u,blue,out[j]/5,out[j]),27)+note('Length = 3 × '+s+' + '+k+' = '+tag(m)+'. Inspect the interior overlap when the kernel width is odd and stride is two.')
})
lab('matching',[r('Top predictions',1,4,3),r('Required IoU',.3,.9,.5,.05)],(n,t)=>{
 let found=new Set(),rows=[['A',.83,true],['A',.81,true],['B',.87,false],['B',.57,true]].map(([a,v,c],j)=>{
  let why=j>=n?'Filtered':!c?'Wrong class':v<t?'Low IoU':found.has(a)?'Duplicate':'Matched'
  if(why==='Matched')found.add(a)
  return `<tr class="${j>=n?'off':''}"><td>${j+1}</td><td>${a}</td><td>${c?'Same':'Different'}</td><td>${fmt(v,2)}<span class="mini"><i style="width:${v*100}%;background:${v>=t?blue:faint}"></i><s style="left:${t*100}%"></s></span></td><td><span class="pill" style="--c:${why==='Matched'?green:why==='Filtered'?muted:orange}">${why}</span></td></tr>`
 })
 let tp=found.size
 return `<table class="tbl"><thead><tr><th>Rank</th><th>Truth</th><th>Class</th><th>IoU · cutoff ${fmt(t,2)}</th><th>Result</th></tr></thead><tbody>${rows.join('')}</tbody></table>`+note(`TP ${tp} · FP ${n-tp} · FN ${2-tp} · precision ${tag(pct(tp/n))} · recall ${tag(pct(tp/2))}. Predictions are matched in score order and each truth box can be claimed once.`)
})
lab('gru',[r('Reset r',0,1,.5,.05),r('Update z',0,1,.75,.05)],(r,z)=>{
 let k=Math.tanh(-.6+r*.8),h=z*.8+(1-z)*k
 return flow(['Old h = 0.8','× reset '+r,'Add input −0.6','tanh → '+fmt(k,3)],3)+plot({x:[-1,1],y:[0,1],yt:[],xt:[-1,-.5,0,.5,1],xf:v=>fmt(v,1),xLabel:'State value',h:150,m:{t:18,b:40},alt:'New state between candidate and old state',body:(X,Y)=>{
  const yy=Y(.42),lo=Math.min(k,.8),hi=Math.max(k,.8)
  return line(X(lo),yy,X(hi),yy,'var(--line)',8)+
   `<circle cx="${X(k)}" cy="${yy}" r="8" fill="${orange}"/><circle cx="${X(.8)}" cy="${yy}" r="8" fill="${blue}"/><circle cx="${X(h)}" cy="${yy}" r="9" fill="${green}" stroke="var(--card)" stroke-width="2.5"/>`+
   txt(X(k),yy-16,'candidate',orange,11.5,'middle',650)+txt(X(.8),yy-16,'old h',blue,11.5,'middle',650)+txt(X(h),yy+27,'new h = '+fmt(h,3),green,12,h>.45?'end':'middle',700)
 }})+
 note('h = '+z+' × 0.8 + '+fmt(1-z)+' × ('+fmt(k,3)+') ≈ '+tag(fmt(h,3))+'. The update gate z slides the new state toward the old one. Try z = 1, then move reset.')
})
lab('tfidf',[r('Occurrences in review',1,8,2),r('Documents containing term',1,100,12)],(f,d)=>{
 let v=Math.log(1+100/(1+d))
 return bars(['Multi-hot','Count','TF-IDF'],[1,f,f*v],Math.max(1,f,f*v))+note('For 100 documents, IDF = ln(1 + 100 / '+(1+d)+') = '+fmt(v,3)+'. TF-IDF = '+tag(fmt(v*f,3))+'.')
})
lab('textruns',[pick('Measure','Test accuracy|Reported model sizes')],i=>i?bars(['One-hot BiLSTM','Embedding BiLSTM'],[15393409,1986177],15393409,count)+note('Trainable parameters from the summaries on pages 22 and 25. Compare recurrent input widths.'):bars(['Unigrams','Bigrams','One-hot LSTM','Embedding','CBOW transfer'],[.8876,.8979,.7826,.8556,.8816],1,x=>fmt(x*100,2)+'%',-1,null,percentTick)+note('Printed IMDb evaluation outputs on pages 16, 18, 23, 26 and 29. These individual runs are not controlled estimates of method superiority.'))
lab('multihead',[pick('Heads','1|2|4|8',2),r('Tokens',3,12,6)],(i,n)=>{
 let h=2**i,size=Math.max(6,Math.min(18,(h>4?72:h>2?110:150)/n))
 return `<div class="heads">${seq(h,j=>`<div>${board(n,n,(x,y,s)=>tile(x,y,s,colors[j%4],.08+.88*Math.exp(-Math.abs(x-(y+j)%n))),size)}${cap('Head '+(j+1))}</div>`).join('')}</div>`+
 note('Illustrative attention patterns, one grid per head (rows = queries, columns = keys) · width 128 / '+h+' = '+tag(128/h+' per head')+' · '+h+' × '+n+'² = '+tag(h*n*n)+' score entries. Each head can learn a different relation.')
})
lab('instruct',[pick('Loss policy','Response only|All real tokens'),pick('Inspect prediction','First answer token|Last answer token')],(m,i)=>{
 let a=['User','2+2','Answer','4','End','Pad']
 return cap('Available context to predict “'+a[3+i]+'”')+strip(a,seq(3+i))+cap('Scored targets for the whole training sequence')+strip(a,m?[1,2,3,4]:[3,4],green)+note('Blue = available earlier tokens for one query. Green = target positions included in the training objective. No loss is placed on padding or the initial role marker here.')
})

