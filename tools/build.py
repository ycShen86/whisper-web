import time
VER=time.strftime('%Y%m%d%H%M')
import html, re, sys
sys.path.insert(0,'/tmp/gen')
import roles
ROLES_HTML=roles.html()
from refs import SPREADS, vis as VISREF, CSS as SPCSS, JS as SPJS
S='/mnt/project-files/whisper-site'
prop=open('/tmp/proposal.html').read()
prop=re.sub(r'<h1[^>]*>.*?</h1>','',prop,flags=re.S)
title='Whisper: Computing Below Full Voice'
body, _, refs = prop.partition('<h2 id="references">References</h2>')
if not refs: body, _, refs = prop.partition('References')
refs=re.sub(r'\s+',' ',refs)
refs=re.sub(r'(https://doi\.org/[^\s<]+)',r'<a href="\1">\1</a>',refs)
def L(text,url):
  global refs
  assert text in refs, text
  refs=refs.replace(text,'<a href="'+url+'">'+text+'</a>',1)
L('Design cognition. In <em>Introduction to Human-Computer Interaction</em>','https://academic.oup.com/book/60808/chapter/529002675')
L('<em>Computers as theatre</em>','https://books.google.com/books?hl=en&amp;lr=&amp;id=kfEEAQAAQBAJ&amp;oi=fnd&amp;pg=PR7&amp;dq=computer+as+theater&amp;ots=RXy74l_qEV&amp;sig=s14r5wUxidwhSsrs3qj3viwOA50#v=onepage&amp;q&amp;f=false')
L('<em>Grapefruit: A book of instructions and drawings</em>','https://monoskop.org/images/archive/6/64/20190320203953%21Ono_Yoko_Grapefruit_A_Book_of_Instructions_and_Drawings_2000.pdf')
CITES=[('manakul',r'Manakul,\s+Liusie,\s+and\s+Gales\s+\(2023\)'),('hornbaek',r'Hornbæk,\s+Kristensson,\s+and\s+Oulasvirta\s+\(2025\)'),('maier',r'Maier,\s+Schneider,\s+and\s+Feuerriegel\s+\(2026\)'),('ouyang',r'Ouyang\s+et\s+al\.,\s+2022'),('ono',r'Yoko\s+Ono’s\s+<em>Grapefruit</em>\s+\(1964/2000\)'),('suchman',r'Suchman\s+\(2007\)'),('horvitz',r'Horvitz\s+\(1999\)'),('laurel',r'Laurel\s+\(2014\)')]
for ck,cp in CITES:
  body,cn=re.subn(cp,lambda m:'<span class="cite" data-ref="'+ck+'">'+m.group(0)+'</span>',body)
  assert cn>=1,ck
L('<em>Human-machine reconfigurations: Plans and situated actions</em>','https://archive.org/details/humanmachinereco0000such')

parts=[
 ('I','Proximity','Who can hear. A whisper reaches only those who lean in.',[
  ('1','Distance','距离','Far away, a voice blurs; near, it sharpens. Past a threshold it is present but unheard.','Fragments read clearly only when you come close; under the hearing threshold they stay almost invisible.','distance',['param_distance_0','param_distance_025','param_distance_05','param_distance_075','param_distance_1'],'Space','Explore: legibility follows the camera distance to each fragment. The hearing threshold sets how far a whisper carries: lower it to diverge, raise it to converge.'),
 ]),
 ('II','Reservation','How settled. Said, but not yet decided.',[
  ('2','Breath','气声','Voiced speech vibrates; a whisper is breath alone.','Filled dots are full voice; hollow dots are whisper.','breath',['state_user_full','state_oracle_full','state_oracle_whisper','state_oracle_aside'],'Form','Registers: full voice, whisper (sotto voce), aside.'),
  ('3','Volume','音量','Amplitude: how loud.','Dot size for the user; share of opaque squares for the AI = agreement across 10 samples.','volume',['volume_user_005','volume_user_025','volume_user_06','volume_user_1','volume_ai_0','volume_ai_025','volume_ai_05','volume_ai_075','volume_ai_1'],'Value','AI volume comes from how many of 10 samples agree; it can never reach full voice on its own.'),
  ('4','Fade','衰减','An envelope: how a sound arrives and leaves.','Ignored whispers loosen and collapse; the grille thins them out.','fade',['param_collapse_0','param_collapse_025','param_collapse_05','param_collapse_075','param_collapse_1','param_grille_0','param_grille_05','param_grille_1'],'Texture','Unconfirmed whispers fade over time unless you take them up.'),
 ]),
 ('III','Trust','Whether to believe. Offered in confidence, off the record.',[
  ('5','Noise','噪声','Signal-to-noise: a weak signal drowns in hiss.','Dots drift off the grid where samples contradict each other.','noise',['param_uncertainty_0','param_uncertainty_025','param_uncertainty_05','param_uncertainty_075','param_uncertainty_1','param_grain_0','param_grain_05','param_grain_1','canary_lost_0','canary_lost_33','canary_lost_66','canary_lost_100'],'Line','Noise is measured, not adjustable: you can check it, or accept it.'),
  ('6','Echo','回声','A reflection: the same sound, later and softer, from somewhere else.','A ghost behind the letters marks an outside source.','echo',['narration_echo','narration_halo','narration_grain'],'Shape','Material from links and search arrives with an echo and its source.'),
 ]),
]
strategies=['Illustrative','Abstract','Emotive','Antithetical']
def ref_cards():
  out=''
  for s in strategies:
    out+=f'''<figure class="ref todo"><div class="ph">reference image</div><figcaption><b>{s}</b><span class="todo-t">Source · element doing the most work · one-paragraph analysis</span></figcaption></figure>'''
  return out
def form(imgs,key):
  fx=f'<div class="fx" data-fx="{key}"></div>'
  if not imgs: return fx
  return fx+'<div class="strip print-only">'+''.join(f'<figure><img loading="lazy" src="assets/print/{i}.svg" alt="{i}"><figcaption>{pcap(i)}</figcaption></figure>' for i in imgs)+'</div>'



import re as _re
def pcap(i):
    def num(t):
        return ('0.'+t[1:]) if _re.fullmatch(r'0\d+',t) else t
    parts=[num(t) for t in i.split('_')[1:]]
    if parts[0]=='lost': parts[-1]+='%'
    return ' '.join(parts)
def lsbody(key,name):
    seq=f'<div><h4 class="blk">Sequence <small>across frames</small></h4><div class="seq">{"".join(f'<div class="todo-box sm">frame {i}</div>' for i in range(1,5))}</div></div>'
    LIVE={'distance':('explore','','live · explore the space','Explore: spatial preview'),
          'volume':('overlap','&view=type','live · overlap, type: who is louder on one skeleton','Overlap: type'),
          'fade':('overlap','&view=elements&preset=2','live · overlap, elements: the AI steps back, rounds off into you, is gone','Overlap: elements')}
    if key=='breath':
        return ('<div class="ls-live"><h4 class="blk">Layout <small>live · one send key: how long you hold it is how the line leaves you</small></h4>'
                '<div class="sx" data-sendfx></div><div class="ls-ex-print todo-box">Live send key: see the website</div></div>'
                f'<div class="ls-seqwide">{seq}</div>')
    if key in LIVE:
        tab,extra,cap,title=LIVE[key]
        return ('<div class="ls-live"><h4 class="blk">Layout <small>'+cap+'</small> <a class="ls-open" href="type/#'+tab+'" target="_blank" rel="noopener">open full</a></h4>'
                '<iframe class="ls-ex'+(' ls-ov' if tab=='overlap' else '')+'" src="type/?embed='+tab+extra+'&v='+VER+'" title="'+title+'" loading="lazy"></iframe>'
                '<div class="ls-ex-print todo-box">Live 3D preview: see the website</div></div>'
                f'<div class="ls-seqwide">{seq}</div>')
    return (f'<div class="two"><div><h4 class="blk">Layout <small>one frame</small></h4><div class="todo-box">Frame from Whisper Room showing {name.lower()} across several fragments</div></div>{seq}</div>')
toc=''; chapters=''; lsrows=''; CHMAP={}
for pn,pname,pline,chs in parts:
  toc+=f'<li class="part"><span>{pn}</span> {pname}<ol>'
  chapters+=f'<header class="part-h" id="part-{pname.lower()}"><span class="num">Part {pn}</span><h2 class="wf">{pname.lower()}</h2><p>{pline}</p></header>'
  chapters+='<div class="ch-tabs" role="tablist">'+''.join(f'<button class="ch-tab{" on" if i==0 else ""}" role="tab" data-ch="{c[5]}"><span class="num">{c[0]}</span><span class="wf">{c[1].lower()}</span></button>' for i,c in enumerate(chs))+'</div>'
  for ci,(n,name,zh,sound,type_,key,imgs,el,build) in enumerate(chs):
    toc+=f'<li><a href="#ch-{key}">{n} {name}</a></li>'
    chapters+=f'''<section class="chapter{" on" if ci==0 else ""}" id="ch-{key}">
<div class="ch-head"><span class="num">{n}</span><h3 class="wf">{name.lower()}</h3></div>
<div class="claim"><div><h4>In sound</h4><p>{sound}</p></div><div><h4>In type</h4><p>{type_}</p></div><div><h4>Element doing the most work</h4><p class="el">{el}</p></div></div>
<h4 class="blk">References</h4>
{SPREADS[key] if key in SPREADS else '<div class="refs">'+ref_cards()+'</div>'}
<h4 class="blk">Form <small>one word, one parameter, moved by the action that changes it in the build</small></h4>
{form(imgs,key)}
<p class="inbuild"><b>In the build →</b> {build} <a href="#ls-{key}">Layout and sequence ↓</a></p>
</section>'''
    lsrows+=f'''<div class="ls-row" id="ls-{key}"><div class="ls-h"><span class="num">{n}</span><a class="wf" href="#ch-{key}">{name.lower()}</a><span class="ls-part">{pname}</span><p>{build}</p></div>
{lsbody(key,name)}</div>'''
    CHMAP[key]=(n,name.lower(),pname)
  toc+='</ol></li>'

overview_rows=''
SEQ='<div class="ls-seqwide"><h4 class="blk">Sequence <small>across frames</small></h4><div class="seq">'+''.join(f'<div class="todo-box sm">frame {i}</div>' for i in range(1,5))+'</div></div>'
def iframe(tab,extra,title,h=''):
    return ('<iframe class="ls-ex'+h+'" src="type/?embed='+tab+extra+'&v='+VER+'" title="'+title+'" loading="lazy"></iframe>'
            '<div class="ls-ex-print todo-box">Live interface: see the website</div>')
INTER=[
 ('send','one send key','Hold it to speak. How long you hold is how the line leaves you: a tap stays a whisper, a hold rises and grows louder, and held long enough it reaches the AI.',['breath','volume'],
  '<div class="sx" data-sendfx></div><div class="ls-ex-print todo-box">Live send key: see the website</div>',''),
 ('explore','walk the room','A brainstorm laid out in space. Walk toward a fragment to read and hear it; the hearing threshold sets how far a whisper carries.',['distance'],
  iframe('explore','','Explore: spatial preview'),'type/#explore'),
 ('overlap-type','two voices, one skeleton','Drag sideways to come in, up for the AI to speak louder, down for it to step back. The index names who leads.',['volume','fade'],
  iframe('overlap','&view=type','Overlap: type',' ls-ov'),'type/#overlap'),
 ('overlap-elements','a square and a circle','The same relationship reduced to the two basic shapes: the AI steps back into an outline, rounds off into you, and is gone.',['fade'],
  iframe('overlap','&view=elements&preset=2','Overlap: elements',' ls-ov'),'type/#overlap'),
]
FIRST={}
lsrows=''
for i,(iid,ix_title,ix_desc,tags,ix_body,full) in enumerate(INTER,1):
    for k in tags: FIRST.setdefault(k,iid)
    tg=''.join(f'<a class="ix-tag" href="#ch-{k}"><span>{CHMAP[k][2]}</span>{CHMAP[k][1]}</a>' for k in tags)
    op=f' <a class="ls-open" href="{full}" target="_blank" rel="noopener">open full</a>' if full else ''
    lsrows+=(f'<div class="ls-row ix" id="ix-{iid}"><div class="ix-h"><span class="num">{i}</span><h3 class="ix-t">{ix_title}</h3><div class="ix-tags">{tg}</div>'
             f'<p>{ix_desc}{op}</p></div><div class="ls-live">{ix_body}</div></div>')
missing=[k for k in CHMAP if k not in FIRST]
if missing:
import re as _re2
def _ib(m):
    k=m.group(1)
    return f'<a href="#ix-{FIRST[k]}">In the interface ↓</a>' if k in FIRST else ''
chapters=_re2.sub(r'<a href="#ls-([a-z]+)">Layout and sequence ↓</a>',_ib,chapters)
for pn,pname,pline,chs in parts:
  for n,name,zh,sound,type_,key,imgs,el,build in chs:
    f='●' if imgs else '○'
    r='●' if key in SPREADS else '○'
    overview_rows+=f'<tr><td>{n}</td><td><a href="#ch-{key}">{name}</a></td><td>{pname}</td><td>{r}</td><td>{f}</td><td>○</td><td>○</td></tr>'

lexicon=[('Tap send','Set a thought down beside you; the AI stays quiet.','Full voice, filled dots, near you'),
('Hold send','Say it aloud and ask for a response.','Fragment moves to the center; prompter prepares'),
('Lean in','Move close to a fragment.','It sharpens; counts as heard'),
('Confirm','Take a whisper up as your own.','Hollow → filled; moves toward the center'),
('Ignore','Leave it.','It fades and collapses'),
('Turn a fragment up','Give it your own weight.','The AI original stays as grey ghost dots'),
('Lower the threshold','Hear the edges.','Rare ideas surface'),
('Check','Verify a noisy word.','Noise becomes a sourced aside with an echo')]
lex=''.join(f'<tr><td class="wf-s">{a}</td><td>{b}</td><td>{c}</td></tr>' for a,b,c in lexicon)

page=f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Whisper · Parts of Speech</title>
<style>
@font-face{{font-family:WDot;src:url(assets/fonts/WhisperDot50-Regular.woff2) format("woff2")}}
@font-face{{font-family:WHollow;src:url(assets/fonts/WhisperHollow50-Regular.woff2) format("woff2")}}
@font-face{{font-family:WDot75;src:url(assets/fonts/WhisperDot75-Regular.woff2) format("woff2")}}
:root{{--ink:#111;--mute:#8a8a8a;--line:#ddd;--paper:#fafaf8;--todo:#c8c8c4;--card:#fff;--panel:var(--panel);--red:#e8321e;color-scheme:light}}:root[data-mode=night]{{--ink:#f0f0ee;--mute:#8c8c8c;--line:#2a2a2a;--paper:#0a0a0a;--todo:#4a4a4a;--card:#121212;--panel:#161616;--red:#ff5a3d;color-scheme:dark}}:root[data-mode=night] .morph img,:root[data-mode=night] #glyphImg{{filter:invert(1) hue-rotate(180deg)}}.mode-t{{display:flex;gap:0;margin-top:auto;flex:none}}.mode-t button{{font:inherit;font-size:11px;letter-spacing:.08em;text-transform:uppercase;border:1px solid var(--line);background:none;color:var(--mute);padding:5px 10px;cursor:pointer}}.mode-t button.on{{background:var(--ink);color:var(--paper);border-color:var(--ink)}}
*{{box-sizing:border-box}}html{{scroll-behavior:smooth}}
body{{margin:0;background:var(--paper);color:var(--ink);font:17px/1.55 "Times New Roman",Times,"Liberation Serif",serif}}
a{{color:inherit}}
nav{{position:fixed;top:0;left:0;bottom:0;width:180px;z-index:9;border-right:1px solid var(--line);display:flex;flex-direction:column;gap:12px;padding:28px 24px;font-size:13px;letter-spacing:.04em;text-transform:uppercase;background:var(--paper)}}body{{padding-left:180px}}
nav a{{text-decoration:none;color:var(--mute)}}nav a:hover{{color:var(--ink)}}nav .home{{color:var(--ink);font-family:WDot;text-transform:none;font-size:22px;margin-bottom:18px}}
main{{max-width:1180px;margin:0 auto;padding:0 32px}}
.wf{{font-family:WDot;font-weight:normal}}
.hero{{min-height:min(88vh,820px);display:flex;flex-direction:column;justify-content:center}}
.hero h1{{font-family:WHollow;font-weight:normal;font-size:clamp(80px,16vw,220px);line-height:1;margin:0;transition:font-family .3s}}
#heroCv{{width:100%;height:clamp(150px,22vw,300px);display:block}}.hero-state{{font-size:13px;color:var(--mute);min-height:1.4em;margin-top:6px}}
.hero .def{{font-size:22px;max-width:760px;margin:28px 0 8px}}.hero .meta{{color:var(--mute);font-size:14px}}
.btn{{display:inline-block;margin-top:28px;padding:12px 22px;border:1px solid var(--ink);text-decoration:none;font-size:14px;letter-spacing:.05em;text-transform:uppercase}}.btn:hover{{background:var(--ink);color:var(--paper)}}
section.top{{padding:90px 0;border-top:1px solid var(--line)}}
.label{{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--mute);margin-bottom:14px}}
h2.sec{{font-family:WDot;font-weight:normal;font-size:56px;margin:0 0 30px}}
.cols3{{display:grid;grid-template-columns:repeat(3,1fr);gap:28px}}.cols3 h4{{margin:0 0 6px;font-size:15px}}
.defs{{display:grid;grid-template-columns:1fr 1fr 1fr;gap:28px;margin-bottom:48px}}.defs h4{{margin:0 0 8px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--mute);font-weight:normal}}.defs h4 small{{text-transform:none;letter-spacing:0}}.defs ol{{margin:0;padding-left:1.2em}}.defs li{{margin-bottom:6px}}.defs .src{{font-size:13px;color:var(--mute)}}.defs .personal p{{font-style:italic;margin:0}}
.terms{{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;margin-top:40px}}.terms div{{border-top:1px solid var(--ink);padding-top:10px}}.terms i{{color:var(--mute)}}
.proposal{{max-width:760px}}
.proposal h3{{font-family:WDot;font-weight:normal;font-size:34px;margin:0 0 4px}}.proposal .by{{color:var(--mute);font-size:13px;margin-bottom:26px}}
.cite{{border-bottom:1px dotted var(--mute);cursor:help}}.cite:hover,.cite:focus{{border-bottom:1px solid var(--ink);outline:none}}
.cite-tip{{position:fixed;left:0;top:0;z-index:80;display:flex;gap:14px;width:min(420px,calc(100vw - 20px));padding:14px;background:var(--paper);color:var(--ink);border:1px solid var(--ink);box-shadow:0 6px 24px rgba(0,0,0,.12);pointer-events:none;opacity:0;transition:opacity .15s;font:14px/1.45 "Times New Roman",Times,"Liberation Serif",serif}}
.cite-tip.on{{opacity:1}}.ct-img{{width:96px;height:auto;align-self:flex-start;flex:none}}
.ct-cover{{flex:none;width:96px;height:136px;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden}}
.ct-book{{background:var(--ink);color:var(--paper);padding:10px 8px;justify-content:space-between}}.ct-book b{{font-size:12px;line-height:1.15;font-weight:normal;hyphens:auto;overflow-wrap:anywhere}}.ct-book i{{font-size:10px;line-height:1.2;opacity:.75}}.ct-book span{{font-size:9px;letter-spacing:.04em;text-transform:uppercase;opacity:.8}}
.ct-paper{{border:1px solid var(--line);padding:8px 7px;gap:4px}}.ct-paper small{{font-size:7px;color:var(--mute);text-transform:uppercase;letter-spacing:.05em}}.ct-paper b{{font-size:9px;line-height:1.2;text-align:center}}.ct-paper span{{font-size:7px;text-align:center;color:var(--mute)}}.ct-paper s{{display:block;height:2px;background:var(--line);margin-top:3px}}
.ct-txt{{min-width:0}}.ct-src{{font-size:12px;color:var(--mute)}}.ct-lab{{margin-top:8px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}}
.cite-tip blockquote{{margin:4px 0 0;font-size:15px;line-height:1.4}}.cite-tip mark{{background:none;color:inherit;box-shadow:inset 0 -.45em 0 var(--line)}}.ct-where{{margin-top:6px;font-size:12px;color:var(--mute)}}
.proposal p{{line-height:1.6}}.refs-list a{{overflow-wrap:anywhere}}.proposal .refs-list p{{font-family:inherit;font-size:13px;line-height:1.45;padding-left:2em;text-indent:-2em}}
.toc{{columns:3;list-style:none;padding:0}}.toc li.part{{break-inside:avoid;margin-bottom:18px;font-weight:600}}.toc li.part span{{color:var(--mute);margin-right:6px}}.toc ol{{list-style:none;padding:4px 0 0;font-weight:normal}}
table{{border-collapse:collapse;width:100%;font-size:14px}}th,td{{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top}}th{{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--mute);font-weight:normal}}
.overview td:nth-child(n+4){{text-align:center}}.overview th:nth-child(n+4){{text-align:center}}
.part-h{{padding:110px 0 30px;border-top:2px solid var(--ink);margin-top:60px}}.part-h h2{{font-size:72px;margin:6px 0}}.part-h p{{font-size:20px;max-width:640px}}
.num{{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--mute)}}
.chapter{{padding:30px 0 60px;display:none}}.chapter.on{{display:block}}.chapter .ch-head{{display:none}}.ch-tabs{{display:flex;flex-wrap:wrap;gap:10px 56px;align-items:baseline;padding:40px 0 10px;border-top:1px solid var(--line)}}.ch-tab{{background:none;border:0;padding:0;cursor:pointer;display:flex;align-items:baseline;gap:14px;color:var(--ink);font:inherit}}.ch-tab .num{{font-size:13px;color:var(--mute)}}.ch-tab .wf{{font-size:64px;line-height:1.1}}.ch-tab:not(.on) .wf{{filter:url(#hollow)}}.ch-tab:not(.on):hover .wf{{opacity:.6}}
.ch-head{{display:flex;align-items:baseline;gap:18px}}.ch-head h3{{font-size:52px;margin:0}}.ch-head .zh{{color:var(--mute)}}
.claim{{display:grid;grid-template-columns:1fr 1fr 220px;gap:28px;margin:20px 0 34px}}.claim h4{{margin:0 0 4px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--mute);font-weight:normal}}.claim p{{margin:0}}.claim .el{{font-family:WDot;font-size:30px;line-height:1.1}}
h4.blk{{font-size:13px;letter-spacing:.08em;text-transform:uppercase;margin:34px 0 12px;font-weight:600}}h4.blk small{{font-weight:normal;color:var(--mute);text-transform:none;letter-spacing:0;margin-left:8px}}
.refs{{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}}.ref{{margin:0}}.ref .ph{{aspect-ratio:4/3;border:1px dashed var(--todo);display:flex;align-items:center;justify-content:center;color:var(--todo);font-size:12px}}
.ref figcaption{{font-size:13px;margin-top:8px}}.ref figcaption b{{display:block}}.todo-t{{color:var(--todo)}}
.fx{{background:var(--card);border:1px solid var(--line);margin-bottom:10px}}.fx-cv{{display:block;width:100%;height:220px;cursor:crosshair;touch-action:none}}.fx-bar{{display:flex;flex-wrap:wrap;align-items:center;gap:14px 22px;padding:12px 16px;border-top:1px solid var(--line);font-size:13px}}.fx-act{{flex:1 1 320px;color:var(--mute)}}.fx-act b{{color:var(--ink);font-weight:600;margin-right:10px;letter-spacing:.04em;text-transform:uppercase;font-size:12px}}.fx-sl{{display:flex;align-items:center;gap:8px;color:var(--mute)}}.fx-sl input{{width:140px;accent-color:var(--ink)}}.fx-v{{font-variant-numeric:tabular-nums;width:2.6em}}.fx-snd,.fx-tg{{font:inherit;font-size:12px;background:none;border:1px solid var(--ink);padding:4px 10px;cursor:pointer;letter-spacing:.04em}}.fx-snd[aria-pressed=true]{{background:var(--ink);color:var(--paper)}}.fx-viz{{width:160px;height:36px}}.print-only{{display:none}}.spec-live{{background:var(--card);border:1px solid var(--line);padding:24px 28px;margin:20px 0}}.sl-bar{{display:flex;gap:16px;align-items:center;margin:18px 0 10px;font-size:13px;color:var(--mute)}}.sl-snd,.sl-seg button{{font:inherit;font-size:12px;border:1px solid var(--ink);background:var(--card);padding:4px 12px;cursor:pointer}}.sl-snd[aria-pressed=true],.sl-seg button.on{{background:var(--ink);color:var(--paper)}}.sl-vopen,.sl-vfab{{font:inherit;font-size:12px;border:1px solid var(--ink);background:var(--card);padding:4px 12px;cursor:pointer;margin-left:auto;white-space:nowrap}}.sl-vfab{{position:fixed;right:24px;bottom:24px;z-index:60;font-family:ui-monospace,Menlo,monospace;padding:8px 14px;box-shadow:0 4px 16px rgba(0,0,0,.08)}}.sl-float{{position:fixed;z-index:61;width:min(460px,calc(100vw - 16px));background:var(--panel);border:1px solid var(--ink);box-shadow:0 10px 30px rgba(0,0,0,.14)}}.sl-float[hidden],.sl-vfab[hidden]{{display:none}}.sl-fhead{{display:flex;align-items:center;gap:10px;padding:8px 10px 8px 14px;border-bottom:1px solid var(--line);cursor:move;user-select:none;touch-action:none;font-family:ui-monospace,Menlo,monospace;font-size:11px;color:var(--mute);letter-spacing:.06em}}.sl-fhead .sl-seg button{{padding:2px 8px;font-size:11px}}.sl-fx{{border:0;background:none;font-size:18px;line-height:1;cursor:pointer;color:var(--ink);padding:0 2px}}.sl-float .sl-vcv{{height:160px}}.sl-ffoot{{display:flex;align-items:center;gap:12px;padding:8px 14px;border-top:1px solid var(--line);font-family:ui-monospace,Menlo,monospace;font-size:11px;color:var(--mute)}}@media print{{.sl-vfab,.sl-float,.sl-vopen{{display:none!important}}}}.sl-viz{{background:var(--panel);border-top:1px solid var(--line);margin:0 -28px -24px}}.sl-viz summary{{cursor:pointer;padding:10px 28px;color:var(--mute);font-family:ui-monospace,Menlo,monospace;font-size:12px;letter-spacing:.08em;display:flex;align-items:center;gap:16px;list-style:none}}.sl-viz summary::-webkit-details-marker{{display:none}}.sl-viz summary::before{{content:'▸';transition:transform .2s}}.sl-viz[open] summary::before{{transform:rotate(90deg)}}.sl-seg{{display:flex;gap:4px;margin-left:auto;letter-spacing:0}}.sl-seg button{{font-family:ui-monospace,Menlo,monospace}}.sl-vcv{{display:block;width:100%;height:150px}}.sl-head{{font-family:ui-monospace,Menlo,monospace;font-size:12px;margin-bottom:14px}}.sl-row{{display:grid;grid-template-columns:110px repeat(5,1fr);gap:6px 14px;align-items:center;border-top:1px solid var(--line)}}.sl-lab{{font-family:ui-monospace,Menlo,monospace;font-size:11px;color:var(--mute)}}.sl-c{{margin:0}}.sl-c canvas{{display:block;width:100%;height:78px}}.sl-c figcaption{{font-family:ui-monospace,Menlo,monospace;font-size:9px;color:var(--mute);margin:-4px 0 4px}}.sl-no{{display:flex;align-items:center;height:78px;font-family:ui-monospace,Menlo,monospace;font-size:10px;color:var(--todo)}}@media(max-width:820px){{.sl-row{{grid-template-columns:70px repeat(5,1fr);gap:4px 6px}}.sl-c canvas,.sl-no{{height:44px}}}}.strip{{display:flex;gap:10px;overflow-x:auto;padding-bottom:8px}}.strip figure{{margin:0;flex:0 0 200px;background:#fff;border:1px solid var(--line);padding:8px}}.strip img{{width:100%;display:block}}.strip figcaption{{font-size:11px;color:var(--mute);margin-top:4px}}
.two{{display:grid;grid-template-columns:1fr 1fr;gap:28px}}.seq{{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}}
.todo-box{{border:1px dashed var(--todo);color:var(--todo);font-size:12px;padding:16px;min-height:150px;display:flex;align-items:center;justify-content:center;text-align:center}}.todo-box.sm{{min-height:110px}}
{SPCSS}
.ls-live{{margin-bottom:22px}}.aiuse{{font-size:13px;color:var(--mute)}}.aiuse a{{color:var(--mute)}}.ix-h{{display:grid;grid-template-columns:28px 1fr;gap:6px 18px;align-items:baseline;margin-bottom:16px}}.ix-h .num{{color:var(--mute);font-size:13px}}.ix-t{{margin:0;font-size:28px;font-weight:400;font-style:italic}}.ix-tags{{grid-column:2;display:flex;flex-wrap:wrap;gap:8px}}.ix-tag{{display:inline-flex;gap:8px;align-items:baseline;border:1px solid var(--ink);padding:3px 10px;font-size:13px;color:var(--ink);text-decoration:none;border-radius:20px}}.ix-tag span{{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--mute)}}.ix-tag:hover{{background:var(--ink);color:var(--paper)}}.ix-tag:hover span{{color:var(--todo)}}.ix-h p{{grid-column:2;margin:2px 0 0;color:var(--mute);max-width:820px}}.ix-miss{{color:var(--mute);border-top:1px solid var(--line);padding-top:24px}}.ls-ex{{display:block;width:100%;height:min(78vh,680px);border:1px solid var(--line);background:var(--card)}}.ls-open{{font-size:12px;color:var(--mute);margin-left:12px;letter-spacing:0;text-transform:none;font-weight:400}}.ls-ex-print{{display:none}}.sx{{background:var(--card);border:1px solid var(--line)}}.sx-cv{{display:block;width:100%;height:440px}}.sx-bar{{display:flex;gap:10px;padding:12px 16px;border-top:1px solid var(--line)}}.sx-in{{flex:1;font:15px ui-monospace,Menlo,monospace;border:0;border-bottom:1px solid var(--ink);padding:6px 2px;background:none;text-transform:lowercase;outline:none}}.sx-bar{{align-items:center}}.sx-send{{flex:none;width:104px;height:104px;border:0;border-radius:50%;background:none;padding:0;cursor:pointer;user-select:none;touch-action:none;-webkit-tap-highlight-color:transparent}}.sx-send:focus-visible{{outline:1px dotted var(--ink);outline-offset:2px}}.sx-key{{display:block;width:100%;height:100%}}.sx-lab{{width:110px;font:12px ui-monospace,Menlo,monospace;color:var(--mute)}}.sx-send.k-ask + .sx-lab{{color:#e8321e}}.sx-keys{{display:flex;flex-wrap:wrap;gap:6px 22px;padding:10px 16px;border-top:1px solid var(--line);font:12px ui-monospace,Menlo,monospace;color:var(--mute)}}.sx-keys b{{color:var(--ink);font-weight:600;margin-right:6px}}.sx-alt{{margin-left:auto}}@media print{{.sx{{display:none}}}}.ls-ov{{height:min(84vh,700px)}}.ls-seqwide .seq{{max-width:100%}}@media print{{.ls-ex{{display:none}}.ls-ex-print{{display:flex}}}}.ls-row{{padding:34px 0;border-top:1px solid var(--line)}}.ls-h{{display:grid;grid-template-columns:28px auto 1fr;gap:4px 18px;align-items:baseline;margin-bottom:14px}}.ls-h .num{{color:var(--mute);font-size:13px}}.ls-h a.wf{{font-size:40px;color:var(--ink);text-decoration:none}}.ls-h .ls-part{{color:var(--mute);font-size:12px;letter-spacing:.08em;text-transform:uppercase}}.ls-h p{{grid-column:2/4;margin:4px 0 0;color:var(--mute)}}.inbuild a{{font-size:13px;color:var(--mute);margin-left:8px}}.inbuild{{margin-top:28px;padding:14px 18px;background:var(--card);border-left:3px solid var(--ink)}}
.typegrid{{display:grid;grid-template-columns:1fr 1fr;gap:60px;align-items:start;margin:60px 0 30px}}.typegrid .lead,.gl-tabs{{margin:0 0 24px;min-height:3.2em;align-items:flex-start}}.cap.ind{{margin-left:8%}}.mcol .morph{{width:80%;margin:40px auto 0}}#glyphImg{{margin-top:40px}}.gl img{{width:100%;display:block}}.gl-tabs{{display:flex;gap:22px}}.gl-tabs button{{font:inherit;background:none;border:0;padding:0;cursor:pointer;color:var(--mute)}}.gl-tabs button.on{{color:var(--ink)}}.gl-tabs button::before{{content:"• "}}
.morph{{position:relative;width:100%;aspect-ratio:1}}.cap{{font-style:italic;color:#444;font-size:16px;line-height:1.55;margin:0;max-width:560px;min-height:4.7em}}.morph img{{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .45s ease}}.morph img.on{{opacity:1}}.morph img.base{{opacity:.3;transition:none}}
.spec img{{width:100%;background:var(--card);border:1px solid var(--line)}}
.gallery{{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}}.gallery img{{width:100%;border:1px solid var(--line);background:#fff}}.gallery figure{{margin:0}}.gallery figcaption{{font-size:12px;color:var(--mute)}}
.wp{{margin:18px 0 0}}.wp img{{width:100%;height:auto;display:block;border:1px solid var(--line)}}
{roles.CSS}{roles.GAL_CSS}img{{-webkit-user-drag:none;user-drag:none;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}}.build-h{{display:flex;align-items:center;gap:40px;flex-wrap:wrap}}.build-h .sec{{margin:0}}.build-intro{{max-width:820px;font-size:18px;margin:22px 0 30px}}.frame{{height:max(640px,88vh);border:1px solid var(--ink);background:#000}}.frame iframe{{width:100%;height:100%;border:0}}
.wf-s{{font-family:WDot;font-size:20px;white-space:nowrap}}
footer{{padding:60px 32px;color:var(--mute);font-size:13px;border-top:1px solid var(--line);text-align:center}}
@media(max-width:820px){{.typegrid,.defs,.cols3,.terms,.claim,.refs,.two,.builds,.gallery{{grid-template-columns:1fr}}.toc{{columns:1}}nav{{position:sticky;width:auto;bottom:auto;flex-direction:row;overflow-x:auto;border-right:0;border-bottom:1px solid var(--line);padding:12px 20px}}.mode-t{{margin:0 0 0 auto}}body{{padding-left:0}}}}
@media print{{.print-only{{display:flex!important}}.fx,.spec-live{{display:none}}body{{padding-left:0}}nav,.btn,.frame{{display:none}}.chapter,.part-h{{break-before:page}}.chapter{{display:block!important}}.ch-tabs{{display:none}}}}
</style><script>/* day / night, shared with the type pages and the room through localStorage 'whisper-mode' */
(function(){{var K='whisper-mode',D=document.documentElement;
var P={{day:{{ink:'#111111',card:'#ffffff',page:'#fafaf8',ghost:'#b5b5b5',mute:'#8a8a86',faint:'#dcdcd8',guide:'#c8c8c4',panel:'#f4f4f2',red:'#e8321e'}},
night:{{ink:'#f0f0ee',card:'#121212',page:'#0a0a0a',ghost:'#5e5e5e',mute:'#8c8c8c',faint:'#2a2a2a',guide:'#3a3a3a',panel:'#161616',red:'#ff5a3d'}}}};
var WT=window.WT={{}};
function apply(m){{m=m==='night'?'night':'day';D.setAttribute('data-mode',m);for(var k in P[m])WT[k]=P[m][k];WT.mode=m;
 var bs=document.querySelectorAll('.mode-t button');for(var i=0;i<bs.length;i++)bs[i].classList.toggle('on',bs[i].getAttribute('data-v')===m);
 try{{window.dispatchEvent(new Event('whisper-mode'))}}catch(e){{}}}}
var saved=null;try{{saved=localStorage.getItem(K)}}catch(e){{}}
apply(saved||(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'night':'day'));
window.setWhisperMode=function(m){{try{{localStorage.setItem(K,m)}}catch(e){{}}apply(m)}};
window.addEventListener('storage',function(e){{if(e.key===K&&e.newValue)apply(e.newValue)}});
document.addEventListener('DOMContentLoaded',function(){{apply(WT.mode);
 var bs=document.querySelectorAll('.mode-t button');for(var i=0;i<bs.length;i++)bs[i].addEventListener('click',function(){{window.setWhisperMode(this.getAttribute('data-v'))}});}});
}})();</script></head><body>
<nav><a class="home" href="#top">whisper</a><a href="#verb">Verb</a><a href="#proposal">Proposal</a><a href="#catalog">Catalog</a><a href="#type">Type</a><a href="#layout">Layout</a><a href="#build">Build</a><div class="mode-t" role="group" aria-label="Day or night"><button data-v="day">Day</button><button data-v="night">Night</button></div></nav>
<main id="top">
<div class="hero"><canvas id="heroCv" aria-label="whisper"></canvas><div id="heroState" class="hero-state"></div>
<p class="def"><b>whis·per</b> (verb): to speak with the breath instead of the full voice, so that only someone close enough can hear.</p>
<p class="meta">Yanchen Shen · Parts of Speech: Reimagining Computing Through Verbs (VIS 2489) · Harvard GSD · Fall 2026</p>
<div><a class="btn" href="room-v3/index.html">Enter the room</a></div></div>

<section class="top" id="verb"><div class="label">01 · Verb</div><h2 class="sec">to whisper</h2>
<div class="defs">
<div><h4>Definition (v.)</h4><ol><li>To speak very softly, using the breath rather than the full voice, especially so that only someone nearby can hear.</li><li>To say something quietly or privately, often to avoid being overheard.</li><li>To make a soft, low sound.</li></ol><p class="src">Source: <a href="https://www.merriam-webster.com/dictionary/whisper">Merriam-Webster</a></p></div>
<div><h4>Etymology</h4><p>From Old English <i>hwisprian</i>, meaning &ldquo;to speak very softly&rdquo; or &ldquo;to murmur.&rdquo; The word is of Germanic origin and is likely imitative of the soft, breathy sounds associated with whispering.</p><p class="src">Source: <a href="https://www.etymonline.com/word/whisper">Etymonline</a></p></div>
<div class="personal"><h4>Personal definition (v.)<br><small>as a mode of interaction</small></h4><p>To communicate through subtle, indirect, and partial expressions that invite attention and interpretation.</p></div>
</div>
<div class="cols3"><div><h4>Proximity</h4><p>It reaches only those who lean in.</p></div><div><h4>Reservation</h4><p>Said, but not yet settled.</p></div><div><h4>Trust</h4><p>Offered in confidence, off the record.</p></div></div>
<div class="terms"><div><b>sotto voce</b><br><i>under the voice.</i> The AI's prompts: questions, options, reminders. Not yet accepted.</div><div><b>aside</b><br><i>said to the audience, not the scene.</i> Notes about a whisper: how sure, from where, what was not seen.</div><div><b>full voice</b><br><i>the voice that settles.</i> What you said, brought in, or confirmed. Only you can raise a whisper to it.</div></div>

</section>

<section class="top" id="proposal"><div class="label">02 · Proposal</div><h2 class="sec">{title.lower()}</h2>
<article class="proposal">{body}<h4 class="blk">References</h4><div class="refs-list">{refs}</div></article></section>

<section class="top" id="catalog"><div class="label">03 · Visual research catalog</div><h2 class="sec">catalog</h2>

<div class="label">Structure</div>
<p style="max-width:760px;font-size:18px">The catalog is ordered by the three relations a whisper sets up. First, who can hear (proximity); then, how settled a thought is (reservation); last, whether to believe it (trust). Each chapter is one sound parameter, and each parameter is one axis of the Whisper type system. Every chapter moves from references, analyzed by formal element, to a form study moved by its interface action. Interface studies, where each parameter lands in an interface action, follow in section 05.</p>
<ol class="toc">{toc}</ol>
<h4 class="blk">Visual reference</h4>
{VISREF}
<h4 class="blk">Letter study</h4>
<div class="typegrid"><div class="mcol"><p class="lead">One drawn skeleton on an 8 × 10 dot grid, with a Times New Roman underlay.</p><p class="cap ind">Times New Roman, resampled onto a dot grid: the printed voice of the page lowered into a whisper on the screen. Each stroke breaks into discrete breaths of ink that read as a letter only together, and only up close.</p><div class="morph" id="morphR" role="img" aria-label="The letter r evolving from the dot grid and Times New Roman Regular and Italic into the Whisper glyph and its parameters"><img class="base" src="assets/motion_r/r_0.svg" alt=""><img class="fr on" src="assets/motion_r/r_0.svg" alt=""><img class="fr" src="assets/motion_r/r_1.svg" alt=""><img class="fr" src="assets/motion_r/r_2.svg" alt=""><img class="fr" src="assets/motion_r/r_3.svg" alt=""><img class="fr" src="assets/motion_r/r_4.svg" alt=""><img class="fr" src="assets/motion_r/r_5.svg" alt=""><img class="fr" src="assets/motion_r/r_6.svg" alt=""><img class="fr" src="assets/motion_r/r_7.svg" alt=""><img class="fr" src="assets/motion_r/r_8.svg" alt=""><img class="fr" src="assets/motion_r/r_9.svg" alt=""><img class="fr" src="assets/motion_r/r_10.svg" alt=""><img class="fr" src="assets/motion_r/r_11.svg" alt=""><img class="fr" src="assets/motion_r/r_12.svg" alt=""><img class="fr" src="assets/motion_r/r_13.svg" alt=""><img class="fr" src="assets/motion_r/r_14.svg" alt=""><img class="fr" src="assets/motion_r/r_15.svg" alt=""><img class="fr" src="assets/motion_r/r_16.svg" alt=""><img class="fr" src="assets/motion_r/r_17.svg" alt=""></div></div><div class="gl"><div class="gl-tabs"><button class="on" data-g="italic_user" data-cap="Italic, round dots: a handwritten slant, the trace of a hand still deciding. Its soft, subtle strokes are weighed inside the computer interface, a thought not yet set in type."><i>Italic</i> · user</button><button data-g="regular_ai" data-cap="Regular, square dots: upright and mechanical, close to a coding typeface. The pixel stays visible, and every letter is spoken at the same even pitch, with no hand behind it.">Regular · AI</button></div>
<p class="cap" id="glyphCap">Italic, round dots: a handwritten slant, the trace of a hand still deciding. Its soft, subtle strokes are weighed inside the computer interface, a thought not yet set in type.</p><img id="glyphImg" src="assets/glyphs/glyphs_italic_user.svg" alt="Whisper glyph set"></div></div>
{chapters}
</section>

<section class="top" id="type"><div class="label">04 · Typography study</div><h2 class="sec">the whisper type system</h2>
<p style="max-width:760px">A particle layer generated from the drawn skeleton (see the letter study in the catalog) changes with how loud, how sure, and who is speaking. The letter shapes stay the same. Three families (Dot, Hollow, Square) in three weights.</p>
<div class="spec-live" id="specLive"></div><div class="spec print-only"><img loading="lazy" src="assets/print/whisper_specimen_sheet.svg" alt="Whisper specimen sheet"></div>
<p><a class="btn" href="type/index.html">Open the type playground</a></p>
</section>

<section class="top" id="layout"><div class="label">05 · Layout</div><h2 class="sec">in the interface</h2>
<p style="max-width:760px;font-size:18px">Each study is one interface action. Its tags name the chapters of the catalog it carries; one action can carry more than one parameter.</p>
{lsrows}
</section>

<section class="top" id="process"><div class="label">Work process</div><figure class="wp"><a href="assets/img/workprocess.png" target="_blank" rel="noopener"><img src="assets/img/workprocess.png?v={VER}" alt="The working board: proposal, visual research, SCAMPER ideation, weekly crits, the type system and the room builds, laid out side by side." loading="lazy"></a></figure></section>

<section class="top" id="build"><div class="label">06 · Interaction build</div><div class="build-h"><h2 class="sec">whisper room</h2><a class="btn" href="room-v3/index.html" target="_blank" rel="noopener">Open full screen</a></div>
<p class="build-intro">A brainstorming room you share with an AI. Name a topic and step in: your words appear where you stand, and how long you hold to send them decides how they leave you, as a whisper, said aloud, or asked of the AI. The AI answers in whispers drawn from ten samples, quieter where the samples disagree. Walk closer to hear a fragment, confirm the ones you want to keep, and let the rest fade. A canary word shows whether the AI is still following your instructions. Before you enter, choose who answers: bring your own Claude API key to brainstorm with Claude live, or run the local sample, where the AI's lines are prepared data and no model is called.</p>{ROLES_HTML}
<div class="frame"><iframe src="room-v3/index.html" title="Whisper Room" loading="lazy"></iframe></div>{roles.gallery(VER)}
</section>



<section class="top" id="sources">

<h4 class="blk">Use of generative AI</h4><p class="aiuse">Interactive demo code was written with Claude (Anthropic), <a href="https://claude.ai">claude.ai</a>, November 2026.</p>
</section>
</main>
<footer>Whisper · Yanchen Shen · Parts of Speech (VIS 2489) · Harvard GSD · Fall 2026<br>© 2026 Yanchen Shen. All Rights Reserved. No part of this site, including the Whisper typefaces, drawings, text and code, may be reproduced or reused without written permission.<br>Reference images belong to their respective owners and are shown for academic study; sources are listed beneath each image.</footer>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="hollow" x="-5%" y="-5%" width="110%" height="110%"><feComponentTransfer in="SourceAlpha" result="a"><feFuncA type="linear" slope="4" intercept="-1.2"/></feComponentTransfer><feMorphology in="a" operator="dilate" radius="2" result="c1"/><feMorphology in="c1" operator="erode" radius="2" result="c"/><feComponentTransfer in="c" result="cb"><feFuncA type="linear" slope="4" intercept="-1.2"/></feComponentTransfer><feMorphology in="cb" operator="dilate" radius="1" result="d"/><feComposite in="d" in2="cb" operator="out" result="o"/><feFlood style="flood-color:var(--ink)"/><feComposite in2="o" operator="in"/></filter></svg>
<script>
(function(){{
function show(key){{var sec=document.getElementById('ch-'+key);if(!sec||!sec.classList.contains('chapter'))return false;
 var tabs=sec.parentNode;var sib=sec;while(sib&&!(sib.classList&&sib.classList.contains('ch-tabs')))sib=sib.previousElementSibling;
 if(sib){{sib.querySelectorAll('.ch-tab').forEach(function(t){{t.classList.toggle('on',t.dataset.ch===key);var s=document.getElementById('ch-'+t.dataset.ch);if(s)s.classList.toggle('on',t.dataset.ch===key);}});}}
 window.dispatchEvent(new Event('resize'));return true;}}
document.querySelectorAll('.ch-tab').forEach(function(t){{t.addEventListener('click',function(){{show(t.dataset.ch);}});}});
function fromHash(){{var h=location.hash;if(h.indexOf('#ch-')===0&&show(h.slice(4))){{var s=document.getElementById(h.slice(1));var tb=s.previousElementSibling;while(tb&&!tb.classList.contains('ch-tabs'))tb=tb.previousElementSibling;(tb||s).scrollIntoView();}}}}
window.addEventListener('hashchange',fromHash);fromHash();
}})();
</script>
<script>
(function(){{var box=document.getElementById('morphR');if(!box)return;var im=box.querySelectorAll('img.fr'),i=0;
function step(){{im[i].classList.remove('on');i=(i+1)%im.length;im[i].classList.add('on');setTimeout(step,i===im.length-1?2200:(i===0?1200:750));}}
setTimeout(step,1200);}})();
document.querySelectorAll('.gl-tabs button').forEach(function(b){{b.onclick=function(){{document.querySelectorAll('.gl-tabs button').forEach(function(x){{x.classList.toggle('on',x===b);}});document.getElementById('glyphImg').src='assets/glyphs/glyphs_'+b.dataset.g+'.svg';document.getElementById('glyphCap').textContent=b.dataset.cap;}};}});
</script>
{SPJS}<script src="type/whisper-glyphs.js?v={VER}"></script><script src="type/whisper.js?v={VER}"></script><script src="assets/form-fx.js?v={VER}"></script><script src="type/whisper-sound.js?v={VER}"></script><script src="assets/specimen-live.js?v={VER}"></script><script src="assets/send-fx.js?v={VER}"></script><script src="assets/cite-tip.js?v={VER}"></script>
<script>
(function(){{
var W=window.Whisper,cv=document.getElementById('heroCv'),st=document.getElementById('heroState');
if(!W||!cv)return;var ctx=cv.getContext('2d'),dpr=Math.min(2,window.devicePixelRatio||1);
var roles=['user','assistant','oracle','creature'],narr=['halo','grain','echo'];
var NUM=['volume','stability','uncertainty','grain','grille','collapse','displacement','distance'];
var lays={{}};function lay(style){{return lays[style]||(lays[style]=W.layout('whisper',{{style:style}}));}}
function rnd(a,b){{return a+Math.random()*(b-a);}}
function pick(a){{return a[Math.floor(Math.random()*a.length)];}}
function randomSet(){{
  var role=pick(roles),R=W.ROLES[role];
  return {{role:role,register:pick(R.registers),narration:pick(narr),style:Math.random()<.5?'regular':'italic',
    volume:rnd(.15,1),stability:rnd(.1,.95),uncertainty:Math.random()<.4?0:rnd(0,.8),grain:Math.random()<.5?0:rnd(0,.9),
    grille:Math.random()<.6?0:rnd(0,.8),collapse:Math.random()<.6?0:rnd(0,.6),displacement:rnd(0,.6),distance:Math.random()<.6?0:rnd(0,.7)}};
}}
var cur=randomSet(),from=Object.assign({{}},cur),to=cur,t0=performance.now()/1000,HOLD=3.2,MORPH=1.4,mouse=null,age0=t0;
cv.addEventListener('mousemove',function(e){{var b=cv.getBoundingClientRect();mouse={{x:e.clientX-b.left,y:e.clientY-b.top}};}});
cv.addEventListener('mouseleave',function(){{mouse=null;}});
function label(p){{var s=p.role+' · '+(W.REGISTERS[p.register]||{{label:p.register}}).label.toLowerCase();
  NUM.forEach(function(k){{if(p[k]>0.02&&!(k==='stability'&&p.role==='user'))s+=' · '+k+' '+p[k].toFixed(2);}});return s;}}
function size(){{var w=cv.clientWidth,h=cv.clientHeight;if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){{cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}}return [w,h];}}
function loop(){{
  var now=performance.now()/1000,e=now-t0;
  if(e>HOLD+MORPH){{from=Object.assign({{}},to);to=randomSet();t0=now;e=0;age0=now;}}
  var u=Math.min(1,Math.max(0,(e-HOLD)/MORPH));u=u*u*(3-2*u);
  var p=Object.assign({{}},u<.5?from:to);NUM.forEach(function(k){{p[k]=from[k]+(to[k]-from[k])*u;}});
  p.age=now-age0;
  var wh=size(),L=lay(p.style),cell=Math.min(wh[0]/(L.width+5),wh[1]/(L.height+2));
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,wh[0],wh[1]);
  var ox=cell*2.5,oy=(wh[1]-L.height*cell)/2;
  var lens=mouse?{{x:(mouse.x-ox)/cell,y:(mouse.y-oy)/cell,radius:9}}:null;
  W.drawCanvas(ctx,W.frame(L,p,now,lens),{{x:ox,y:oy,cell:cell,ink:WT.ink,paper:WT.page,ghost:WT.ghost}});
  if(st)st.textContent=label(u<.5?p:Object.assign({{}},p));
  requestAnimationFrame(loop);
}}
requestAnimationFrame(loop);
}})();
</script>
<script>(function(){{function no(e){{if(e.target&&e.target.tagName==='IMG')e.preventDefault();}}document.addEventListener('contextmenu',no);document.addEventListener('dragstart',no);}})();</script></body></html>'''
open(S+'/index.html','w').write(page)
open(S+'/LICENSE','w').write('''Copyright (c) 2026 Yanchen Shen. All Rights Reserved.

This repository and the website built from it, including the Whisper typefaces,
drawings, text, images and code, may not be copied, modified, distributed or
reused, in whole or in part, without the prior written permission of the author.

Third-party reference images shown in the visual research catalog remain the
property of their respective owners and are included for academic study only.
''')
print(len(page))
