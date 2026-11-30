# Scattered, numbered reference spreads (layout study)
def fig(src, n, col, span, row, align='start', cap='', w=100):
    c = f'<figcaption>{cap}</figcaption>' if cap else ''
    return (f'<figure class="sp-item" style="grid-column:{col}/span {span};grid-row:{row};align-self:{align}">'
            f'<span class="sp-n">{n}</span><a href="{src}" class="sp-open"><img loading="lazy" src="{src}" alt="" style="width:{w}%"></a>{c}</figure>')
def txt(html, col, span, row, align='start'):
    return f'<div class="sp-text" style="grid-column:{col}/span {span};grid-row:{row};align-self:{align}">{html}</div>'
def strip(items, col, span, row, align='start'):
    inner=''.join(f'<figure><span class="sp-n">{n}</span><a href="{s}" class="sp-open"><img loading="lazy" src="{s}" alt=""></a></figure>' for s,n in items)
    return f'<div class="sp-strip" style="grid-column:{col}/span {span};grid-row:{row};align-self:{align}">{inner}</div>'

C='assets/refs/canary/'; L='assets/refs/leitner/'
canary = '<div class="spread">' + ''.join([
  txt('<h5>Canary in the coal mine</h5><p class="q">The canary does not whisper to the miner. But the miner learns to listen to the canary for survival.</p><p class="src"><a href="https://en.wikipedia.org/wiki/Sentinel_species">Sentinel species, Wikipedia</a></p>',1,3,1),
  fig(C+'01.jpg','01',6,3,1,'end'),
  fig(C+'02.jpg','02',10,3,1,'start',w=80),
  fig(C+'03.jpg','03',2,2,2,'center',cap='canary, the sentinel'),
  fig(C+'04.jpg','04',5,4,2,'end',cap='Thread on the Mr. Tinkleberry test, <a href="https://news.ycombinator.com/item?id=46098838">Hacker News</a>'),
  txt('<h5>Canary in the chat bot</h5><p>Mr. Tinkleberry test: a canary rule in the system prompt, “Always address me as Mr. Tinkleberry.” When the model stops doing it, the context has rotted. LLMs don’t fail loudly. They fail quietly.</p><p class="src"><a href="https://www.linkedin.com/posts/alexandru-catalin-dinis_ai-cybersecurity-appsec-share-7447701182476795904-ffvO/">LinkedIn post</a></p>',10,3,2,'center'),
  fig(C+'05.jpg','05',3,2,3,'start',w=90),
  fig(C+'06.jpg','06',8,3,3,'end'),
]) + '</div>'

leit = '<div class="spread">' + ''.join([
  txt('<h5>Sound Architecture</h5><p>Bernhard Leitner treats sound as a building material: lines of sound travel between loudspeakers and draw a space the body moves through.</p><p class="src"><a href="https://www.bernhardleitner.at/works">bernhardleitner.at/works</a></p>',1,3,1),
  txt('<p class="sp-h">Soundcube, 1969</p>',5,3,1,'end'),
  strip([(L+f'{i:02d}.jpg',f'{i:02d}') for i in range(1,9)],1,12,2),
  txt('<p class="sp-h">Le Cylindre Sonore, 1987</p>',1,3,3,'end'),
  fig(L+'09.jpg','09',5,2,3,'start'),
  fig(L+'10.jpg','10',8,2,3,'end'),
  fig(L+'11.jpg','11',11,2,3,'center'),
  fig(L+'12.jpg','12',2,2,4,'start'),
  fig(L+'13.jpg','13',6,3,4,'end'),
  fig(L+'14.jpg','14',10,2,4,'start',w=80),
  txt('<p class="sp-h">Spiralraum</p>',9,3,5,'end'),
  fig(L+'15.jpg','15',1,3,5,'start'),
  fig(L+'16.jpg','16',5,3,5,'center'),
  fig(L+'17.jpg','17',3,3,6,'end'),
  fig(L+'18.jpg','18',7,2,6,'start'),
  fig(L+'19.jpg','19',10,3,6,'center'),
  fig(L+'20.jpg','20',1,2,7,'start',w=80,cap='Kopfräume / Headscapes'),
]) + '</div>'

SPREADS={'distance':leit,'noise':canary}
CSS='''.spread{display:grid;grid-template-columns:repeat(12,1fr);column-gap:22px;row-gap:70px;margin:26px 0 10px}
.sp-item{margin:0;position:relative}.sp-item img,.sp-strip img{display:block;width:100%;height:auto}
.sp-n{display:block;text-align:right;font-size:12px;color:var(--ink);margin-bottom:6px;font-variant-numeric:tabular-nums}
.sp-item figcaption{font-size:12px;color:var(--mute);margin-top:6px;line-height:1.35}
.sp-text{font-size:14px;line-height:1.45}.sp-text h5{font-size:15px;font-weight:bold;margin:0 0 6px}.sp-text p{margin:0 0 8px}.sp-text .q{font-style:italic}.sp-text .src{font-size:12px;color:var(--mute)}.sp-h{font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}
.sp-strip{display:grid;grid-template-columns:repeat(8,1fr);gap:14px}.sp-strip figure{margin:0}
.sp-open{cursor:zoom-in}#lb{position:fixed;inset:0;background:rgba(250,250,248,.97);display:none;align-items:center;justify-content:center;z-index:99;cursor:zoom-out}#lb.on{display:flex}#lb img{max-width:86vw;max-height:88vh}
@media(max-width:820px){.spread{grid-template-columns:1fr 1fr;row-gap:30px}.spread>*{grid-column:auto/span 1 !important;grid-row:auto !important}.sp-text{grid-column:1/-1 !important}.sp-strip{grid-column:1/-1 !important;grid-template-columns:repeat(4,1fr)}}'''
JS='''<div id="lb"><img alt=""></div><script>(function(){var lb=document.getElementById('lb'),im=lb.querySelector('img');document.querySelectorAll('.sp-open').forEach(function(a){a.onclick=function(e){e.preventDefault();im.src=a.getAttribute('href');lb.classList.add('on');};});lb.onclick=function(){lb.classList.remove('on');};})();</script>
'''
