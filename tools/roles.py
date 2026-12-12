# Who is in the room: a simple map of each role's reach, function, place and relations.
CSS = '''
.roles{margin:8px 0 34px}
.roles h4{margin:0 0 10px}
.roles svg{width:100%;height:auto;display:block;font-family:"Times New Roman",Times,"Liberation Serif",serif;overflow:visible}
.roles .k{fill:var(--ink)}.roles .m{fill:var(--mute)}.roles .r{fill:var(--red)}
.roles .sk{stroke:var(--ink);fill:none}.roles .sm{stroke:var(--mute);fill:none}.roles .sr{stroke:var(--red);fill:none}
.roles .pf{fill:var(--paper)}
.roles-more{margin-top:16px}.roles-more summary{cursor:pointer;color:var(--mute);font-size:14px;list-style:none}.roles-more summary::-webkit-details-marker{display:none}.roles-more summary::before{content:'+ ';}.roles-more[open] summary::before{content:'\\2212  ';}.roles-more summary:hover{color:var(--ink)}.roles-more .cmp{margin:14px 0 0}.roles-more .cmp img{display:block;width:100%;height:auto;border:1px solid var(--line);border-radius:6px;background:#fff}
.roles table{width:100%;border-collapse:collapse;margin-top:10px;font-size:14px;line-height:1.4}
.roles th,.roles td{text-align:left;vertical-align:top;padding:7px 12px 7px 0;border-top:1px solid var(--line)}
.roles th{font-weight:normal;color:var(--mute);font-size:12px;letter-spacing:.06em;text-transform:uppercase}
.roles td:first-child{white-space:nowrap;padding-right:18px}
.roles td.ai{color:var(--red)}
@media(max-width:700px){.roles table{font-size:13px}.roles td:first-child{white-space:normal;padding-right:10px}}
'''

SVG = '''<svg viewBox="0 0 1000 470" role="img" aria-label="Diagram of who is in the room: you, the oracle, the creature, the canary, the materials and the assistant, and where each acts.">
<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--ink)"/></marker>
<marker id="ahr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--red)"/></marker></defs>
<!-- the room -->
<rect x="1" y="1" width="650" height="468" class="sm" stroke-dasharray="2 5"/>
<text x="18" y="28" class="m" font-size="13" letter-spacing="1.5">THE ROOM · A SPACE YOU WALK</text>
<!-- you, your range, the oracle's line -->
<circle cx="290" cy="275" r="152" class="sr" stroke-dasharray="3 6" stroke-width="1.5"/>
<circle cx="290" cy="275" r="82" class="sk" stroke-dasharray="1 5" stroke-width="1.5"/>
<circle cx="290" cy="275" r="9" class="k"/>
<text x="306" y="281" class="k" font-size="19" font-style="italic">you</text>
<text x="290" y="384" class="m" font-size="13" text-anchor="middle">your range: whisper or say here</text>
<text x="290" y="448" class="r" font-size="13" text-anchor="middle">the oracle's line: carry past it to ask</text>
<!-- topic and canary -->
<text x="250" y="108" class="k" font-size="15" text-anchor="middle">topic</text>
<circle cx="282" cy="103" r="4" class="r"/>
<text x="292" y="108" class="r" font-size="13">canary word</text>
<!-- oracle -->
<rect x="486" y="56" width="30" height="30" class="pf" style="stroke:var(--red)" stroke-width="2"/>
<text x="526" y="70" class="r" font-size="19">oracle</text>
<text x="526" y="88" class="m" font-size="12">model · 10 samples</text>
<path d="M372,232 C450,200 490,160 500,96" class="sk" marker-end="url(#ah)"/>
<text x="452" y="196" class="k" font-size="13">ask</text>
<path d="M488,92 C450,150 410,200 352,238" class="sr" stroke-dasharray="4 4" marker-end="url(#ahr)"/>
<text x="512" y="150" class="r" font-size="13">whispers, quieter</text>
<text x="512" y="166" class="r" font-size="13">where samples</text>
<text x="512" y="182" class="r" font-size="13">disagree</text>
<!-- whisper fragment and lean in -->
<text x="18" y="214" class="r" font-size="13">a fragment:</text>
<text x="18" y="230" class="m" font-size="12">walk close, lean in,</text>
<text x="18" y="245" class="m" font-size="12">confirm, make mine,</text>
<text x="18" y="260" class="m" font-size="12">or let it fade</text>
<!-- creature -->
<g transform="translate(520,355)"><circle r="3" class="r"/><circle cx="9" cy="-6" r="2.2" class="r"/><circle cx="-8" cy="5" r="2.4" class="r"/><circle cx="6" cy="9" r="1.8" class="r"/><circle cx="-5" cy="-9" r="2" class="r"/></g>
<text x="540" y="350" class="r" font-size="17">creature</text>
<text x="540" y="368" class="m" font-size="12">turns up where a</text>
<text x="540" y="383" class="m" font-size="12">whisper lost the</text>
<text x="540" y="398" class="m" font-size="12">canary word; met by</text>
<text x="540" y="413" class="m" font-size="12">walking, never called</text>
<path d="M372,112 C470,150 500,260 512,338" class="sm" stroke-dasharray="2 4" marker-end="url(#ah)"/>
<!-- sidebar -->
<rect x="690" y="1" width="309" height="200" class="sk"/>
<text x="708" y="30" class="k" font-size="19">materials</text>
<text x="708" y="54" class="m" font-size="13">images, files, links you bring</text>
<text x="708" y="72" class="m" font-size="13">wait here, unread by the AI</text>
<text x="708" y="170" class="k" font-size="13">drag one in: it lands</text>
<text x="708" y="187" class="k" font-size="13">where you stand</text>
<path d="M690,175 C560,200 430,250 308,272" class="sk" marker-end="url(#ah)"/>
<rect x="690" y="236" width="309" height="233" class="sk pf" stroke-dasharray="4 4"/>
<text x="708" y="265" class="k" font-size="19">assistant</text>
<text x="708" y="289" class="m" font-size="13">small local model, knows only</text>
<text x="708" y="307" class="m" font-size="13">this room, cannot search the web</text>
<text x="708" y="345" class="k" font-size="13">explains what you see,</text>
<text x="708" y="363" class="k" font-size="13">adds time, parks the canary,</text>
<text x="708" y="381" class="k" font-size="13">takes you back to a place</text>
<path d="M690,452 C590,452 420,420 302,290" class="sk" stroke-dasharray="1 4" marker-start="url(#ah)" marker-end="url(#ah)"/>
<text x="708" y="440" class="m" font-size="12">the room pauses while you are here</text>
</svg>'''

ROWS = [
  ('you', '', 'Write where you stand; hold to whisper, say, or ask. Walk, lean in, confirm or let fade. Set the canary and the session length.', 'The room'),
  ('oracle', 'ai', 'Claude through your own API key, or the local sample. Answers an ask with whispers drawn from ten samples; it can bring an image from the web. Speaks at full voice only once you confirm.', 'Past your range, in the room'),
  ('creature', 'ai', 'Marks a region that has started to forget the canary word. Cannot be summoned.', 'Wherever a whisper lost the canary'),
  ('canary', 'ai', 'A keyword the oracle must keep. It trembles when a whisper drops it.', 'Beside the topic, or parked'),
  ('materials', '', 'Hold what you bring. The AI does not read them until you drag one in.', 'Side panel'),
  ('assistant', '', 'A local helper that only knows this room: explains, adds time, moves you back to a region.', 'Side panel'),
]

def html():
  rows = ''.join('<tr><td class="%s">%s</td><td>%s</td><td>%s</td></tr>' % (c, n, d, w) for n, c, d, w in ROWS)
  return ('<div class="roles"><h4 class="blk">Who is in the room</h4>' + SVG +
          '<details class="roles-more" open><summary>Chatbot vs Whisper room</summary><figure class="cmp"><a href="assets/img/chatbot-vs-whisper-room.webp" target="_blank" rel="noopener"><img loading="lazy" src="assets/img/chatbot-vs-whisper-room.webp" width="1600" height="2795" alt="Six comparisons between a chatbot interface and the Whisper room: expressing certainty, the space of conversation, the rhythm of turn-taking, controlling attention, memory and retention, authority and trust"></a></figure></details></div>')

STAGES = [
  ('00-brain', 'Who answers', 'Bring your own Claude API key (the default), or run the local sample.'),
  ('01-entry', 'Entry', 'Design briefs roll by. Take the one in the window, roll the die, or type your own.'),
  ('02-room', 'In the room', 'Mid-session: you stand in your own range among earlier whispers. The hearing threshold sits at the top right.'),
  ('03-draft', 'Writing', 'Typed words appear where you stand.'),
  ('04-carry', 'Carry', 'Holding Enter widens the ring toward the oracle’s line.'),
  ('05-asked', 'Asked', 'Released past the line: the oracle’s ten samples gather beside you as grains.'),
  ('06-lean', 'Lean in', 'One whisper up close: 4 of 10 samples agree. Confirm it, or let it fade.'),
  ('07-map', 'Map of the walk', 'The whole space and the path you took.'),
  ('08-share', 'Share of voice', 'Each region placed by how much was yours and how much was the oracle’s.'),
  ('09-stay', 'Stay or leave', 'Every 5 minutes the room asks, with the share of voice behind.'),
  ('10-leave', 'Leaving', 'Whispers fade and the session becomes an emblem: the square is the oracle, the circle is you.'),
]
GAL_CSS = '''
.room-gal{margin-top:22px}
.room-gal summary{cursor:pointer;color:var(--mute);font-size:14px;list-style:none}.room-gal summary::-webkit-details-marker{display:none}
.room-gal summary::before{content:'+ '}.room-gal[open] summary::before{content:'\\2212  '}.room-gal summary:hover{color:var(--ink)}
.rg-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:28px 22px;margin-top:16px}
.rg-grid figure{margin:0}.rg-grid img{width:100%;height:auto;display:block;border:1px solid var(--line)}
.rg-grid figcaption{font-size:14px;line-height:1.4;margin-top:8px}.rg-grid figcaption b{font-weight:normal;margin-right:6px}.rg-grid figcaption span{color:var(--mute)}
.rg-grid .n{display:none}:root[data-mode=night] .rg-grid .d{display:none}:root[data-mode=night] .rg-grid .n{display:block}
@media(max-width:700px){.rg-grid{grid-template-columns:1fr}}
'''
def gallery(ver=''):
  q = ('?v=' + ver) if ver else ''
  figs = ''.join(
    '<figure><img class="d" src="assets/img/room/%s.jpg%s" alt="%s, day" loading="lazy"><img class="n" src="assets/img/room/%s-night.jpg%s" alt="%s, night" loading="lazy">'
    '<figcaption><b>%02d · %s</b><span>%s</span></figcaption></figure>' % (k, q, t, k, q, t, i, t, d)
    for i, (k, t, d) in enumerate(STAGES))
  return '<details class="room-gal" open><summary>Interface stages</summary><div class="rg-grid">' + figs + '</div></details>'
