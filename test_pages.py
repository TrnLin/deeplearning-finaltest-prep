"""Smoke-test both generated pages with Playwright and local Chrome, without a server."""
from pathlib import Path
from shutil import which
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
            const lab=$('#lesson-'+l.id+' .lab'),body=lab.querySelector('.drawing')
            let verify=()=>{
              if(/undefined|NaN|Infinity/.test(body.innerHTML))throw Error(l.id)
              if(document.documentElement.scrollWidth>innerWidth || lab.scrollWidth>lab.clientWidth+1)issues.push(l.id+' overflow')
              if([...body.querySelectorAll('svg')].some(x=>x.clientHeight<4||x.clientWidth<5))issues.push(l.id+' invisible')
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
    # Check both highlighting and exact copyable text, including notebook magics and f-strings.
    assert page.evaluate("""() => {
      let count=0
      for(const c of book.filter(c=>c.cells)){
        notebook(c)
        const code=$$('#cells code')
        if(code.length!==c.cells.length)throw Error('Missing code in chapter '+c.n)
        for(const [i,[n,,s]] of c.cells.entries()){
          if(code[i].textContent!==s)throw Error('Code changed in '+c.n+' cell '+n)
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
    page.click("#bookmap")
    assert page.locator(".indexrow").count()==128
    page.fill("#indexsearch","GRU reset")
    page.click(".jump")
    page.wait_for_selector('a.here[href="#gru"]')
    page.click("#lesson-gru .code")
    assert page.locator("#cells pre").count()==4
    page.click('[data-range="all"]')
    assert page.locator("#cells pre").count()==26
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
      let tests={check:0,oral:0}
      for(let c of book) {
        choose(c.n)
        $('#start').click()
        for(let l of round.items){
          let a=l.check[1]
          if(a.startsWith('='))$('#number').value=a.slice(1)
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
      }
      home()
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
    page.click("#begin")
    assert page.evaluate("round.items.length===10 && round.items.every(x=>x.n>=8&&x.n<=14) && new Set(round.items).size===10")
    assert page.locator("#clock").inner_text() in ('15:00','14:59')
    for i in range(10):
        page.fill("#draft","A <b>sample</b> response")
        page.click("#answered")
    assert page.locator("blockquote b").count()==0
    page.evaluate("$$('#grades select').forEach(x=>x.selectedIndex=x.length-1)")
    page.click("#grades button")
    assert '100 / 100' in page.locator("h1").inner_text()
    page.click("#return")
    page.click('[data-min="10"]')
    page.click('#begin')
    page.click("#skip")
    page.evaluate("round.deadline=Date.now()-500")
    page.wait_for_selector("#grades")
    assert page.locator("#grades select").count()==2
    assert not errors, errors
    browser.close()
    print('Guide, code search, persistence, both practice modes, retry, timer and grading passed.')

