# Floating, overlapping reference clouds: hover parts them, click opens.
import random, html as H
C='assets/refs/canary/'; L='assets/refs/leitner/'

def cloud(text_html, groups, seed, height=520):
    """groups: list of (label, cx%, cy%, spread%, [(src, n, caption, w_px), ...])"""
    rnd=random.Random(seed); items=''; labels=''
    for label,cx,cy,sp,its in groups:
        labels+=f'<span class="cl-g" style="left:{cx}%;top:{max(0,cy-sp-6)}%">{label}</span>'
        k=len(its)
        for j,it in enumerate(its):
            src,n,cap,w=it[:4]; href=it[4] if len(it)>4 else src
            # spread items on a loose arc around the cluster centre, with jitter
            ang=(j/k)*6.283+rnd.uniform(-.5,.5); r=sp*rnd.uniform(.25,1)
            x=cx+r*1.35*__import__('math').cos(ang); y=cy+r*__import__('math').sin(ang)
            x=min(100-(w/2+12)/10.0,max(34,x)); y=min(78,max(6,y))
            items+=(f'<a class="cl-i"'+(f' href="{href}" target="_blank" rel="noopener"' if href!=src else '')+f' data-x="{x:.1f}" data-y="{y:.1f}" data-ph="{rnd.uniform(0,6.28):.2f}" style="width:{w}px;left:{x:.1f}%;top:{y:.1f}%">'
                    f'<img loading="lazy" src="{src}" alt=""><span class="cl-n">{n}</span><span class="cl-c">{cap}</span></a>')
    return f'<div class="cloud" style="height:{height}px"><div class="cl-text">{text_html}</div>{labels}{items}</div>'

leit_text='<h5>Sound Architecture</h5><p>Bernhard Leitner treats sound as a building material: lines of sound travel between loudspeakers and draw a space the body moves through.</p><p class="src"><a href="https://www.bernhardleitner.at/works">bernhardleitner.at/works</a></p>'
leit=cloud(leit_text,[
  ('Soundcube, 1969',40,40,22,[(L+f'{i:02d}.jpg',f'{i:02d}',f'Soundcube, 1969 · sheet {i}',120) for i in range(1,9)]),
  ('Le Cylindre Sonore, 1987',64,52,18,[(L+'09.jpg','09','Le Cylindre Sonore · plan',120),(L+'10.jpg','10','Le Cylindre Sonore · section',130),(L+'11.jpg','11','Le Cylindre Sonore · score',140),(L+'12.jpg','12','Le Cylindre Sonore · sound fields',120),(L+'13.jpg','13','Le Cylindre Sonore, Parc de la Villette',170),(L+'14.jpg','14','Le Cylindre Sonore · descent',100)]),
  ('Spiralraum',84,40,16,[(L+'15.jpg','15','Spiralraum · drawing',160),(L+'16.jpg','16','Spiralraum · model',160),(L+'17.jpg','17','Spiralraum · installation',150),(L+'18.jpg','18','Spiralraum · installation',140),(L+'19.jpg','19','Spiralraum · installation',110),(L+'20.jpg','20','Kopfräume / Headscapes',100)]),
],seed=7)

can_text='<h5>Canary in the coal mine</h5><p class="q">The canary does not whisper to the miner. But the miner learns to listen to the canary for survival.</p><p class="src"><a href="https://en.wikipedia.org/wiki/Sentinel_species">Sentinel species, Wikipedia</a></p><h5 style="margin-top:18px">Canary in the chat bot</h5><p>Mr. Tinkleberry test: a canary rule in the system prompt, “Always address me as Mr. Tinkleberry.” When the model stops doing it, the context has rotted. LLMs don’t fail loudly. They fail quietly.</p><p class="src"><a href="https://news.ycombinator.com/item?id=46098838">Hacker News</a> · <a href="https://www.linkedin.com/posts/alexandru-catalin-dinis_ai-cybersecurity-appsec-share-7447701182476795904-ffvO/">LinkedIn</a></p>'
can=cloud(can_text,[
  ('Canary in the coal mine',44,40,18,[(C+'01.jpg','01','Miner with a canary cage',200),(C+'02.jpg','02','Miners with canaries',180),(C+'03.jpg','03','Canary, the sentinel',150)]),
  ('Canary in the chat bot',74,42,18,[(C+'04.jpg','04','Mr. Tinkleberry test, Hacker News thread',210),(C+'05.jpg','05','Mr. Tinkleberry test, LinkedIn post',130),(C+'06.jpg','06','The Mr. Tinkleberry Test, infographic',150)]),
],seed=3)

SPREADS={'distance':leit,'noise':can}

CSS='''.cloud{position:relative;margin:26px 0 10px;overflow:visible;overflow-x:clip}
.cl-text{position:absolute;left:0;top:0;width:22%;font-size:14px;line-height:1.45;z-index:1}.cl-text h5{font-size:15px;font-weight:bold;margin:0 0 6px}.cl-text p{margin:0 0 8px}.cl-text .q{font-style:italic}.cl-text .src{font-size:12px;color:var(--mute)}.cl-text .hint{font-size:12px;color:var(--mute);font-style:italic;margin-top:14px}
.cl-g{position:absolute;transform:translateX(-50%);font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--mute);white-space:nowrap;pointer-events:none}
.cl-i{position:absolute;display:block;transform:translate(-50%,-50%);transition:box-shadow .2s;cursor:zoom-in;will-change:transform}
.cl-i img{display:block;width:100%;height:auto;box-shadow:0 1px 6px rgba(0,0,0,.12);transition:transform .25s}
.cl-i .cl-n{position:absolute;right:0;top:-17px;font-size:12px;color:var(--ink)}
.cl-i .cl-c{position:absolute;left:0;top:100%;margin-top:5px;font-size:12px;color:var(--mute);white-space:nowrap;opacity:0;transition:opacity .2s}
.cl-i.hot{z-index:50}.cl-i.hot img{transform:scale(1.7)}.cl-i.hot .cl-c{opacity:1;top:calc(100% + 35%)}
#lb{position:fixed;inset:0;background:rgba(250,250,248,.97);display:none;flex-direction:column;align-items:center;justify-content:center;z-index:99;cursor:zoom-out}#lb.on{display:flex}#lb img{max-width:86vw;max-height:82vh}#lb p{font-size:14px;color:var(--mute);margin-top:12px}
@media(max-width:820px){.cloud{height:auto !important;display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}.cl-text{position:static;width:auto;grid-column:1/-1}.cl-g{display:none}.cl-i{position:relative;left:auto !important;top:auto !important;width:auto !important;transform:none !important}}'''

JS='''<div id="lb"><img alt=""><p></p></div><script>(function(){
var lb=document.getElementById('lb'),lim=lb.querySelector('img'),lcap=lb.querySelector('p');lb.onclick=function(){lb.classList.remove('on');};
var clouds=[].slice.call(document.querySelectorAll('.cloud'));
var mob=matchMedia('(max-width:820px)');
clouds.forEach(function(cl){
  var its=[].slice.call(cl.querySelectorAll('.cl-i')),m=null,hot=null;
  its.forEach(function(a,i){a.style.zIndex=10+i;a.onclick=function(e){e.preventDefault();lim.src=a.querySelector('img').getAttribute('src');lcap.textContent=a.querySelector('.cl-n').textContent+'  '+a.querySelector('.cl-c').textContent;lb.classList.add('on');};
    a.onmouseenter=function(){if(hot)hot.classList.remove('hot');hot=a;a.classList.add('hot');};a.onmouseleave=function(){a.classList.remove('hot');if(hot===a)hot=null;};});
  cl.addEventListener('mousemove',function(e){var b=cl.getBoundingClientRect();m={x:e.clientX-b.left,y:e.clientY-b.top};});
  cl.addEventListener('mouseleave',function(){m=null;});
  var cur=its.map(function(){return{x:0,y:0};});
  function tick(t){
    if(!mob.matches){var W=cl.clientWidth,Hh=cl.clientHeight;t/=1000;
    its.forEach(function(a,i){
      var bx=parseFloat(a.dataset.x)/100*W,by=parseFloat(a.dataset.y)/100*Hh,ph=parseFloat(a.dataset.ph);
      var fx=Math.sin(t*.35+ph)*10,fy=Math.cos(t*.28+ph*1.3)*8,px=0,py=0;
      if(m&&a!==hot){var dx=bx-m.x,dy=by-m.y,d=Math.sqrt(dx*dx+dy*dy)||1,R=170;if(d<R){var f=(1-d/R);f=f*f*110;px=dx/d*f;py=dy/d*f;}}
      var c=cur[i];c.x+=(fx+px-c.x)*.12;c.y+=(fy+py-c.y)*.12;
      a.style.transform='translate(-50%,-50%) translate('+c.x.toFixed(1)+'px,'+c.y.toFixed(1)+'px)';
    });}
    requestAnimationFrame(tick);}
  requestAnimationFrame(tick);
});
})();</script>
'''

U='assets/refs/uncertainty/'; T='assets/refs/theatre/'
unc_text='<h5>LLM uncertainty</h5><p class="q">Uncertainty: what lies between 0 and 1.</p><p>Epistemic uncertainty comes from what the model has not seen; aleatoric uncertainty is noise in the world itself. Together they are the model’s prediction uncertainty.</p><p class="src"><a href="https://imerit.ai/resources/blog/a-comprehensive-introduction-to-uncertainty-in-machine-learning-all-una/">iMerit</a> · <a href="https://today.usc.edu/ai-and-the-human-problem-of-uncertainty/">USC Today</a> · <a href="https://www.nvidia.com/en-au/glossary/computer-vision/">NVIDIA</a> · <a href="https://excavating.ai">Excavating AI</a></p>'
unc=cloud(unc_text,[
  ('Model uncertainty',44,42,18,[(U+'02.jpg','01','What happens when AI faces the human problem of uncertainty? USC Today',120),(U+'03.jpg','02','Types of uncertainty, iMerit',170),(U+'09.jpg','03','Crawford &amp; Paglen, Excavating AI (2019): Magritte’s apple, labelled by an object detector',150,'https://excavating.ai')]),
  ('Epistemic · aleatoric',66,44,18,[(U+'04.jpg','04','Epistemic uncertainty',150),(U+'05.jpg','05','Aleatoric uncertainty',140),(U+'06.jpg','06','Prediction uncertainty',190),(U+'07.jpg','07','Categorizing uncertainty in an ML project',160)]),
  ('Computer vision',86,46,10,[(U+'08.jpg','08','Computer vision: from input image to output class, NVIDIA',220)]),
],seed=11)

thr_text='<h5>Whisper amplifier</h5><p>Cue to performers · speak out loud the whisper.</p><p><i>sotto voce</i>: Italian for “under the voice”: said, sung or played so quietly that only people nearby can hear.</p><p class="src">Brenda Laurel, <i>Computers as Theatre</i>, ch. 1 and 2</p>'
thr=cloud(thr_text,[
  ('Computers as Theatre',48,44,14,[(T+'01.jpg','01','Laurel, Computers as Theatre: the stage whisper',230),(T+'02.jpg','02','Laurel, Computers as Theatre: “sotto voce”',190)]),
  ('Theatre cues',76,44,12,[(T+'03.jpg','03','Theatre lighting cues: positions and directions',210)]),
],seed=5)
SPREADS.update({'volume':unc,'breath':thr})

G='assets/refs/gallery/'
gal_text='<h5>Whispering gallery</h5><p>Under a dome or a curved wall, a whisper does not cross the room. It creeps along the surface and arrives, intact, on the far side. Lord Rayleigh explained it at St Paul’s around 1878; the same wave, trapped in a glass sphere, is now a whispering-gallery mode of light.</p><p class="src"><a href="https://en.wikipedia.org/wiki/Whispering_gallery">Whispering gallery</a> · <a href="https://en.wikipedia.org/wiki/Whispering-gallery_wave">Whispering-gallery wave</a>, Wikipedia</p><p class="src"><a href="https://doi.org/10.1038/nphoton.2016.184">Kim et al., Nature Photonics 2016</a> · <a href="https://doi.org/10.1038/srep06396">Zhu et al., Sci. Rep. 2014</a> · <a href="https://doi.org/10.1038/s41598-021-93295-5">Yu &amp; Vollmer, Sci. Rep. 2021</a></p>'
gal=cloud(gal_text,[
  ('Space',44,46,14,[(G+'03.jpg','03','Whispering-gallery wave, 69 Hz, St Paul’s scale, Wikipedia',130),(G+'01.jpg','01','Grand Central Terminal, New York',210),(G+'02.jpg','02','Whispering Gallery, St Paul’s Cathedral, London',200)]),
  ('Whispering-gallery modes',78,44,16,[(G+'04.jpg','04','WGM microcavity, Springer Nature',160),(G+'05.jpg','05','Disk vs. limaçon cavity, Kim et al. 2016',210),(G+'06.jpg','06','Free space into a WGM cavity, Zhu et al. 2014',210),(G+'07.jpg','07','Lattice-confined atoms, Yu and Vollmer 2021',150)]),
],seed=17)
SPREADS['echo']=gal

C='assets/refs/character/'
chr_text='<h5>Who are you talking to?</h5><p>Assistant, oracle, creature. Each character brings a different feeling to the conversation: should I trust this or not? Which character suits which task?</p><p><b>Confessional.</b> A voice through a grille to someone half seen.</p><p><b>Oracle.</b> A question whispered to an unseen authority; the answer comes back ambiguous, and the listener makes its meaning.</p><p><b>Cthulhu.</b> An unknowable speaker given a face so people can address it. When I whisper to software, whom do I picture?</p><p><b>Shoggoth with smiley face.</b> A friendly mask over an unfamiliar body. Same sentence, different mask: does the reply change?</p><p class="src"><a href="https://cfa.lmu.edu/labandgallery/exhibitions/confess">Trina McKillen, Confess, Laband Art Gallery</a> · <a href="https://en.wikipedia.org/wiki/Oracle_bone">Oracle bone</a> · <a href="https://en.wikipedia.org/wiki/Cthulhu">Cthulhu</a>, Wikipedia · <a href="https://journals.openedition.org/hybrid/4880?lang=en">Hybrid</a></p>'
chr_=cloud(chr_text,[
  ('Confessional',38,36,14,[(C+'01.jpg','01','Trina McKillen, Bless Me Child For I Have Sinned, 2010–2018',150),(C+'02.jpg','02','The confessional grille',130)]),
  ('Oracle',52,60,3,[(C+'03.jpg','03','Oracle bone, Shang dynasty, Academia Sinica',130)]),
  ('Cthulhu',74,32,22,[(C+'04.jpg','04','Cthulhu, Wikipedia',220),(C+'05.jpg','05','H. P. Lovecraft, sketch of Cthulhu, 1934',110),(C+'06.jpg','06','Cthulhu rising',120),(C+'07.jpg','07','Tentacled face, drawing',170),(C+'08.jpg','08','Tentacled head, marble',110)]),
  ('Shoggoth',90,70,3,[(C+'09.jpg','09','Shoggoth with smiley face, @TetraspaceWest, 2023',190)]),
],seed=23,height=560)
SPREADS['echo']=gal+chr_

V='assets/refs/visual/'
vis_text='<h5>Whisper · visual reference</h5><p>A first mood board for the whole catalog: a word squeezed and broken by noise, the gesture of a hand cupped to the ear, light bent through a lens, text that passes through walls.</p><p class="src"><a href="https://fonts.google.com/specimen/Archivo?preview.script=Latn">Archivo, Google Fonts</a> · <a href="https://www.npr.org/sections/health-shots/2019/05/13/722141820/we-gossip-about-52-minutes-a-day-that-may-not-be-as-toxic-as-it-sounds">NPR</a> · <a href="https://victorianweb.org/sculpture/usa/rogers1c.jpg">Victorian Web</a></p>'
vis=cloud(vis_text,[
  ('Font with noise',42,44,16,[(V+'01.jpg','01','WHISPER set in Archivo, stretched and broken',200),(V+'02.jpg','02','Noise, close up',100),(V+'03.jpg','03','Noise in the counters',100),(V+'04.jpg','04','Noise field',110)]),
  ('Gesture',68,40,18,[(V+'05.jpg','05','We gossip about 52 minutes a day, NPR',200),(V+'06.jpg','06','Marble figure listening, Victorian Web',130)]),
  ('Optics · walls',90,46,6,[(V+'07.jpg','07','Light through a lens, plates',110),(V+'08.jpg','08','A practical guide to walking through walls',130)]),
],seed=31,height=540)

R='assets/refs/trace/'
trc_text='<h5>Camera ring reconstruction</h5><p>Many partial views build one shared form; each new view changes it. Small cues accumulate into a shared result.</p><p>Show how each whisper reshapes one shared text.</p>'
trc=cloud(trc_text,[
  ('Camera ring',52,42,10,[(R+'01.jpg','01','Photogrammetry: a ring of cameras around one object',320)]),
  ('Perspective grid',80,46,8,[(R+'02.jpg','02','A space rebuilt from one perspective grid',290)]),
],seed=9,height=460)
SPREADS['fade']=trc
