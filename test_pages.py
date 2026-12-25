"""Smoke-test both generated pages with Playwright and local Chrome, without a server."""
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

here=Path(__file__).resolve().parent
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which("google-chrome") or which("chromium"),args=["--no-sandbox"])
    page=browser.new_page()
    errors=[]
    page.on("pageerror",lambda err: errors.append(str(err)))
    page.set_default_timeout(4500)
    page.goto((here/'index.html').as_uri())
    assert page.evaluate("all.length===128 && all.every(x=>!!labs[x.id])")
    for width in [1280,390,320]:
        page.set_viewport_size({"width":width,"height":880})
        report=page.evaluate("""() => {
          const issues=[],seen=new Set()
          for (let l of all) {
            history.replaceState(null,'','#'+l.id)
            renderGuide()
            if(current!==l)throw Error("Navigation "+l.id)
            if($$('.lesson[open]').length!==chapter(l.n).lessons.length)throw Error("Missing content "+l.id)
            if(new Set($$('[id]').map(x=>x.id)).size!==$$('[id]').length)throw Error("Duplicate IDs "+l.id)
            const follow=$('#lesson-'+l.id+' .follow')
            follow.open=true
            if(follow.querySelector('p').textContent!==l.follow.a)throw Error('Follow-up '+l.id)
            const lab=$('#lesson-'+l.id+' .lab'),body=lab.querySelector('.drawing')
            let verify=()=>{
              if(/undefined|NaN|Infinity/.test(body.innerHTML))throw Error(l.id)
              if(document.documentElement.scrollWidth>innerWidth || lab.scrollWidth>lab.clientWidth+1)issues.push(l.id+' overflow')
              if([...body.querySelectorAll('svg')].some(x=>x.clientHeight<4||x.clientWidth<5))issues.push(l.id+' invisible')
              for(const bars of body.querySelectorAll('.bars')){
                const widths=[...bars.querySelectorAll('.track,.axis>div')].map(el=>el.clientWidth)
                if(Math.max(...widths)-Math.min(...widths)>1)issues.push(l.id+' inconsistent bar scales')
                for(const el of bars.querySelectorAll('.track i')){
                  if(el.style.width==='0%' && el.getBoundingClientRect().width>0)issues.push(l.id+' visible zero bar')
                }
              }
            }
            verify()
            let init=body.innerHTML
            for(let el of lab.querySelectorAll('.knobs select,.knobs input,.knobs .seg')){
              if(el.matches('.seg')){
                if(el.querySelectorAll('[aria-checked="true"]').length!==1)issues.push(l.id+' segmented state')
                for(let b of el.querySelectorAll('button')){
                  b.click()
                  if(b.getAttribute('aria-checked')!=='true')issues.push(l.id+' segmented click')
                  if(body.innerHTML!==init)seen.add(l.id)
                  verify()
                }
                continue
              }
              let choices=el.options?[...el.options].map(x=>x.value):[el.min,el.max]
              for(let v of choices){
                el.value=v;el.dispatchEvent(new Event('input'))
                if(body.innerHTML!==init)seen.add(l.id)
                verify()
              }
            }
            lab.querySelector('.reset').click()
            if(body.innerHTML!==init)issues.push(l.id+' failed reset')
          }
          return [seen.size,Array.from(new Set(issues)),all.filter(l=>!seen.has(l.id)).map(l=>l.id)]
        }""")
        print(width,report,flush=True)
        assert report == [128,[],[]]
    for width in [1280,390]:
        page.set_viewport_size({"width":width,"height":800})
        page.goto((here/'index.html').as_uri()+"#sets")
        page.wait_for_selector("#lesson-sets[open]")
        page.select_option("#lesson-sets select","1")
        page.click("#lesson-sets > summary")
        assert page.locator(".lesson[open]").count()==4
        page.click("#collapse")
        assert page.locator(".lesson[open]").count()==0
        page.click("#expand")
        assert page.locator(".lesson[open]").count()==5
        assert page.input_value("#lesson-sets select")=="1"
        page.click("#collapse")
        if width<740:
            page.click("#browse")
        page.click('.subs a[href="#learn"]')
        page.wait_for_selector("#lesson-learn[open]")
        page.wait_for_function("Math.abs($('#lesson-learn').getBoundingClientRect().top-(innerWidth<740?57:61))<2")
        assert page.locator(".lesson[open]").count()==1
        assert page.locator('.subs .here').get_attribute('href')=='#learn'
        page.click("#lesson-learn > summary")
        if width<740:
            page.click("#browse")
        page.click('.subs a[href="#learn"]')
        page.wait_for_selector("#lesson-learn[open]")
        page.click("#expand")
        page.evaluate("$('#lesson-generate').scrollIntoView()")
        page.wait_for_function("$('.subs .here').hash==='#generate'")
        assert page.input_value("#lesson-sets select")=="1"
        page.click("footer a[href='#tensor']")
        page.wait_for_selector("#lesson-tensor[open]")
        assert page.locator(".lesson[open]").count()==9
        assert page.evaluate("scrollY")==0
    # Include slider combinations that can move text and tangents outside the SVG.
    for width in (320, 1300):
        page.set_viewport_size({"width":width,"height":800})
        page.evaluate("""() => {
          const host=$('.drawing')
          for (const [id,...args] of [
             ['learn',0,.35], ['learn',4,.35], ['momentum',0,0], ['momentum',.8,0],
             ['activation',0,5], ['activation',2,-5], ['activation',2,5],
             ['binary',.01,0], ['manifold',100,4], ['embedding',0], ['gru',0,1]
          ]){
             host.innerHTML=labs[id].draw(...args)
             const svg=host.querySelector('svg.plot'),{width,height}=svg.viewBox.baseVal
             for(const el of svg.querySelectorAll('text,line,rect')){
                const b=el.getBBox()
                if(b.x< -1||b.y< -1||b.x+b.width>width+1||b.y+b.height>height+1)
                  throw Error('Out of bounds in '+id+' '+el.outerHTML)
             }
          }
        }""")
    # The sidebar hides and returns, by button and by key, and the choice survives a reload.
    page.set_viewport_size({"width":1440,"height":850})
    page.goto((here/'index.html').as_uri()+"#descent")
    page.wait_for_selector("#lesson-descent[open]")
    wide=lambda: page.evaluate("[$('#library').getBoundingClientRect().right>0 && getComputedStyle($('.library-panel')).visibility==='visible', $('article').clientWidth, $('#lesson-descent svg.plot').clientWidth]")
    shown,width_open,plot_open=wide()
    assert shown and page.get_attribute('#sidetoggle','aria-expanded')=='true'
    page.click('#sidetoggle')
    page.wait_for_function("$('.library-panel').getBoundingClientRect().width===0")
    page.wait_for_timeout(450)
    shown,width_closed,plot_closed=wide()
    assert not shown and width_closed>=width_open+200 and plot_closed>=plot_open, (width_open,width_closed,plot_open,plot_closed)
    assert page.get_attribute('#sidetoggle','aria-expanded')=='false' and page.get_attribute('#sidetoggle','aria-label')=='Show sidebar'
    page.reload()
    page.wait_for_selector("#lesson-descent[open]")
    assert page.evaluate("document.documentElement.dataset.side")=='closed'
    page.keyboard.press('[')
    page.wait_for_function("$('.library-panel').getBoundingClientRect().width>200")
    page.fill('#lessonSearch','[')
    page.locator('#lessonSearch').press('[')
    assert page.evaluate("document.documentElement.dataset.side")=='open'
    page.fill('#lessonSearch','')
    # Text and figure sit side by side when the article is wide, and stack when it is not.
    assert page.evaluate("getComputedStyle($('#lesson-descent .lbody')).display")=='grid'
    page.set_viewport_size({"width":1000,"height":850})
    assert page.evaluate("getComputedStyle($('#lesson-descent .lbody')).display")=='block'
    # Check quantities and boundary cases in the figures, beyond smoke-testing their controls.
    page.evaluate("""() => {
      const check=(ok,msg)=>{if(!ok)throw Error(msg)}
      const render=(key,...args)=>{
        const box=document.createElement('div')
        box.innerHTML=labs[key].draw(...args)
        return box
      }
      const read=(key,...args)=>render(key,...args).textContent
      check(read('descent',1,.75,2).includes('distance by 0.5'), 'Overshoot')
      check(!read('affine',0,1).includes('Order matters') && !read('affine',90,0).includes('Order matters'),'Commuting transforms')
      check(read('affine',90,1).includes('Order matters'),'Noncommuting transforms')
      check(!read('activation',2,0).includes('Tangent at x') && read('activation',2,1).includes('Tangent at x'),'ReLU kink')
      for(let model=0;model<3;model++){
        const chart=render('curves',20,model)
        const series=[...chart.querySelectorAll('polyline')].map(line=>[...line.points].map(p=>p.y))
        check(series.length===2 && series.every(s=>s.length===20 && s.every(y=>y>=26 && y<=chart.querySelector('svg').height.baseVal.value-42)), 'Plot outside axes')
        if(!model)check(chart.textContent.includes('0.586 / 0.626'),'Underfit gap')
      }
      check(read('pipeline',10).includes('(B, 7, 7, 512) → (B, 512)'), 'Global pooling')
      check(read('pipeline',11).includes('(B, 512) → (B, 1)') && read('pipeline',11).includes('513 parameters'), 'Dense stage')
      const pads=(w,h)=>[...render('letter',w,h).querySelectorAll('text')].filter(t=>t.textContent==='Pad')
      check(!pads(400,400).length && pads(800,400).length===2 && pads(800,400).every(t=>t.getAttribute('x')==='170') && pads(400,800).every(t=>t.getAttribute('y')==='104'),'Pad axes')
      check(read('letter',800,400,0).includes('xywh = (28, 140, 56, 56)'), 'Padding coordinates')
      check(read('letter',400,800,0).includes('xywh = (140, 28, 56, 56)'), 'Portrait coordinates')
      check(read('letter',800,400,1).includes('entire object was cropped out'), 'Lost object')
      check(read('letter',500,300,1).includes('xywh = (0, 74.67, 74.67, 149.33)'), 'Partial crop')
      check(read('letter',400,400,1).includes('Both transforms agree'), 'Square crop')
      check(read('residual',2,2,1).includes('2,048') && read('residual',2,2,0).includes('2,112') && read('residual',2,1,1).includes('Mismatch'),'Projection stride and bias')
      const memory=render('sequence',600,30000,64)
      check(memory.textContent.includes('72 MB') && memory.querySelector('.axis').textContent.includes('60'), 'Memory units')
      const one=gridTargets(.2,.3,false),two=gridTargets(.2,.3,true)
      check(one.classes.join('')==='000000010000010000000000000000000000' && one.owners[13]===1 && sum(one.owners)===1,'Class footprint')
      check(two.classes[7]===1 && two.owners[13]===2 && two.classes[13]===2,'Center collision')
      check(read('yolo',.2,.3,0).includes('Box[2, 1] = [0.5, 0.4, 0.1, 0.2, 1]'),'YOLO encoding')
      for(let i=0;i<=90;i++)for(let j=0;j<=80;j++){
        const target=gridTargets(i/100,j/100,false)
        check(sum(target.owners)===1 && target.classes.length===36 && target.classes[target.owners.indexOf(1)]===1,'Outside grid')
      }
      check(read('boxloss',1,.6,1,.8,.3).includes('IoU = 0.6. Mixing units would give 0.'),'IoU units')
      for(const [part,last,strict] of [[0,'210,368','210,224'],[1,'315,480','315,336']]){
        check(read('window',120,24,part,0).includes('label '+last+'. 144 labels'),'Weather labels')
        check(read('window',120,24,part,1).includes('label '+strict+'. All targets'),'Strict split')
      }
      check(read('lora',1,2).includes('Schematic') && findLesson('shift').steps[1][1].includes('probabilities'),'Projection and softmax')
      check(read('sample',1,1,5,.05).includes('Retained 1 token with'),'Top-p cutoff')
      for(const [key,term] of Object.entries({linear:'end-to-end',multihead:'dot-product',instruct:'instruction-fine',catruns:'fitting',camcalc:'heatmaps',textruns:'bag-of-words',rag:'retrieval-augmented',ensemble:'ensembling'})){
        check(findLesson(key).refs[0].includes(term),'Book link '+key)
      }
      for(const l of all.filter(l=>l.context)){
        notebook(chapter(l.n),l.range,l.context)
        check($('#context').innerText===l.context,'Reader context '+l.id)
        modal.close()
      }
      for(const [key,term] of Object.entries({bn:'BatchNormalization',separable:'SeparableConv2D',gru:'layers.GRU',rlhf:'542nd'})){
        const l=findLesson(key)
        notebook(chapter(l.n),l.range)
        check($('#cells').textContent.includes(term),'Wrong cells for '+key)
        modal.close()
      }
      const letter=findLesson('letter')
      notebook(chapter(12),letter.range)
      check($('#cells .reader-note pre').textContent.includes('pad_to_aspect_ratio=True'), 'Padding correction missing from reader')
      modal.close()
      notebook(chapter(13),[27,27])
      check($('#cells .reader-note pre').textContent.includes('print(f"Test MAE') && $('#cells code').textContent.includes('print("Test MAE'),'Reader correction')
      modal.close()
      brief()
      check(!$('#modal').textContent.includes('January') && $('#modal').textContent.includes('10 minutes'),'Exam brief')
      $('#modal .localPDF').click()
      check($('#modal a').getAttribute('href')==='references/exam.pdf#page=1','PDF setup')
      modal.close()
    }""")
    # Check both highlighting and exact copyable text, including notebook magics and f-strings.
    assert page.evaluate("""() => {
      let count=0
      for(const c of book.filter(c=>c.cells)){
        notebook(c)
        const code=$$('#cells code')
        if(code.length!==c.cells.length)throw Error('Missing code in chapter '+c.n)
        const annotations=$$('#cells aside.reader-note')
        if(annotations.length!==Object.keys(c.notes||{}).length)throw Error('Missing notes in chapter '+c.n)
        for(const [i,[n,,s]] of c.cells.entries()){
          if(code[i].textContent!==s)throw Error('Code changed in '+c.n+' cell '+n)
          if(c.notes?.[n]){
            const [note,fix]=c.notes[n],aside=code[i].closest('.cell').previousElementSibling
            if(aside.querySelector('p')?.textContent!==note || aside.querySelector('pre')?.textContent!==fix)
              throw Error('Incorrect study note in '+c.n+' cell '+n)
          }
          count++
        }
        modal.close()
      }
      return count
    }""")==742
    for theme in ['light','dark']:
        page.evaluate("theme=>{document.documentElement.dataset.theme=theme;notebook(chapter(3),[135,144])}", theme)
        page.fill('#cellsearch','keras.optimizers.RMSprop(learning_rate=0.1)')
        assert page.locator('#cells pre').count()==1
        assert page.locator('#cells .py-class',has_text='RMSprop').count()==1
        colors=page.evaluate("""() => ['code','.py-class','.py-function','.py-argument','.py-literal']
            .map(sel=>getComputedStyle($('#cells '+sel)).color)""")
        assert len(set(colors))==5
        page.click('#close')
    page.locator('#theme').click()
    page.locator('#exam').click()
    page.locator('#close').click()
    page.fill("#lessonSearch","210,368")
    page.locator(".subs a[href='#window']").click()
    page.wait_for_selector("#lesson-window .follow[open]")
    page.click("#bookmap")
    assert page.locator(".indexrow").count()==128
    page.fill("#indexsearch","GRU reset")
    page.click(".jump")
    page.wait_for_selector('a.here[href="#gru"]')
    page.click("#lesson-gru .code")
    assert page.locator("#cells code").count()==1 and "layers.GRU(" in page.inner_text("#cells code")
    page.click('[data-range="all"]')
    assert page.locator("#cells code").count()==26
    page.click("#close")
    page.fill("#lessonSearch","Grad-CAM")
    page.locator(".subs a[href='#cam']").click()
    page.click("#lesson-cam .code")
    page.fill("#cellsearch","grad")
    assert page.locator("#cells pre").count()>0
    page.click("#close")
    page.click("#lesson-cam .review")
    assert page.locator("#lesson-feature .review").get_attribute("aria-pressed")=="false"
    page.reload()
    assert page.locator("#lesson-cam .review").get_attribute("aria-pressed")=="true"
    page.goto((here/'quiz.html').as_uri()+"#8")
    print(page.evaluate("""() => {
      let tests={check:0,oral:0,follow:0}
      for(let c of book) {
        choose(c.n)
        $('#start').click()
        for(let l of round.items){
          let a=l.check[1]
          if(a.startsWith('=')){$('#working').value='formula';$('#number').value=a.slice(1)}
          else if(a.startsWith('>')) {
            for(let t of a.slice(1).split('>'))$$('[data-item]').find(x=>x.textContent.endsWith(t)).click()
          }else $$('.choice').find(x=>x.innerText.trim()===a).querySelector('input').click()
          $('#submit').click()
          if(!$('.good'))throw Error('Mismatch '+l.id)
          tests.check++;$('#next').click()
        }
        $('#return').click();$('#speak').click()
        for(let l of round.items){
          $('#reveal').click()
          if(!$('#compare').innerText.includes(l.a))throw Error(l.id)
          $('#yes').click();tests.oral++
        }
        $('#return').click();$('#deeper').click()
        for(const l of round.items){
          if(!l.key || l.a!==findLesson(l.id).follow.a)throw Error('Follow-up '+l.id)
          $('#reveal').click()
          if($('#compare p').textContent!==l.a || !$('#compare a').href.endsWith('#'+l.id))throw Error(l.id)
          $('#yes').click();tests.follow++
        }
      }
      home()
      start('oral',[deeper(findLesson('window'))])
      $('#reveal').click();$('#again').click();$('#return').click()
      if(oral.window!=='clear'||oral['window.follow']!=='again')throw Error('Shared progress')
      $('#revisit').click();$('#reveal').click();$('#yes').click();$('#return').click()
      start('check',[findLesson('dense')])
      $('#number').value='5';$('#submit').click();$('#next').click();$('#return').click()
      $('#retry').click()
      if(round.items.length!==1)throw Error('Wrong queue')
      $('#number').value='136';$('#submit').click();$('#next').click();$('#return').click()
      if(!$('#retry').disabled)throw Error('Retry did not clear')
      return tests
    }"""),flush=True)
    page.click("#speak")
    page.click("#reveal")
    page.click("#again")
    page.click("#exit")
    page.click("#revisit")
    page.click("#reveal")
    page.click("#yes")
    page.click("#return")
    assert page.locator("#revisit").count()==0
    page.locator('[data-min="15"]').click()
    page.locator('#scope').select_option("tutorial")
    page.check("#mix")
    page.select_option('#chapter','3')
    assert page.is_checked('#mix')
    page.click("#begin")
    assert page.evaluate("round.items.filter(l=>l.key).length===5")
    assert page.evaluate("round.items.length===10 && round.items.every(x=>x.n>=8&&x.n<=14) && new Set(round.items).size===10")
    assert page.locator("#clock").inner_text() in ('15:00','14:59')
    for i in range(10):
        page.fill("#draft","A <b>sample</b> response")
        page.click("#answered")
    assert page.locator("blockquote b").count()==0
    page.evaluate("$$('#grades select').forEach(x=>x.selectedIndex=x.length-1)")
    page.click("#grades button")
    assert '100 / 100' in page.locator("h1").inner_text()
    page.click('#bar nav a.active')
    page.click('[data-min="10"]')
    page.click('#begin')
    page.click("#skip")
    page.evaluate("round.deadline=Date.now()-500")
    page.wait_for_selector("#grades")
    assert page.locator("#grades select").count()==2
    # Simulate a delayed timer callback in a throttled / resumed browser tab.
    page.evaluate("""() => {
      for(const action of ['answered','skip']){
        home()
        $('#begin').click()
        round.deadline=Date.now()-100
        $('#'+action).click()
        if(round.completed.size!==1||!round.completed.has(0)||$('#s1-0')||!$('#s0-0'))
          throw Error('An unseen answer became scorable after expiry')
      }
    }""")
    archive=here/'COSC3007-study.zip'
    if archive.exists():
        with TemporaryDirectory() as folder, ZipFile(archive) as package:
            package.extractall(folder)
            page.goto((Path(folder)/'index.html').as_uri()+'#yolo')
            page.wait_for_selector('#lesson-yolo')
            assert page.evaluate("""() => {
              const refs=all.filter(l=>l.pages)
              return bundledPDFs && refs.length===48 && refs.every(l=>pdf(l).includes('references/'+pad(l.n)+'.pdf#page='+l.pages.split('–')[0]))
            }""")
            page.click('#exam')
            assert page.get_attribute('#modal a','href')=='references/exam.pdf#page=1'
    assert not errors, errors
    browser.close()
    print('Guide, code search, persistence, all practice modes, retry, timer and grading passed.')

