/* Read: hover a citation in the proposal to see the source and one sentence from it.
   To use a real cover, drop an image at assets/refs/read/<key>.jpg and set img below. */
(function(){
var R={
manakul:{kind:'paper',t:'SelfCheckGPT: Zero-resource black-box hallucination detection for generative large language models',a:'Manakul, Liusie & Gales',y:'2023',v:'EMNLP 2023',q:'However, for hallucinated facts, stochastically sampled responses are likely to diverge and contradict one another.',w:'Abstract',u:'https://aclanthology.org/2023.emnlp-main.557/'},
hornbaek:{kind:'book',t:'Introduction to Human-Computer Interaction',a:'Hornbæk, Kristensson & Oulasvirta',y:'2025',v:'Oxford University Press',q:'Understanding how designers think is central to HCI’s ability to produce useful knowledge.',w:'Ch. 31, Design cognition, abstract',u:'https://doi.org/10.1093/oso/9780192864543.003.0031'},
maier:{kind:'paper',t:'Partnering with generative AI: Model-led and human-led interaction in human-AI co-creation',a:'Maier, Schneider & Feuerriegel',y:'2026',v:'CHI 2026',q:'…the model-led mode substantially improved idea quality but reduced idea diversity and users’ perceived idea ownership…',w:'Abstract (arXiv 2510.23324)',u:'https://arxiv.org/abs/2510.23324'},
ouyang:{kind:'paper',t:'Training language models to follow instructions with human feedback',a:'Ouyang et al.',y:'2022',v:'NeurIPS 2022',q:'Making language models bigger does not inherently make them better at following a user’s intent.',w:'Abstract, first sentence',u:'https://arxiv.org/abs/2203.02155'},
ono:{kind:'book',t:'Grapefruit',sub:'A book of instructions and drawings',a:'Yoko Ono',y:'1964 / 2000',v:'Simon & Schuster',q:'Imagine one thousand suns in the sky at the same time. Let them shine for one hour.',w:'Tunafish Sandwich Piece, 1964 spring',u:''},
suchman:{kind:'book',t:'Human-Machine Reconfigurations',sub:'Plans and situated actions',a:'Lucy Suchman',y:'2007',v:'Cambridge University Press',q:'I take the boundaries between persons and machines to be discursively and materially enacted rather than naturally effected…',w:'Ch. 1',u:''},
horvitz:{kind:'paper',t:'Principles of mixed-initiative user interfaces',a:'Eric Horvitz',y:'1999',v:'CHI ’99',q:'If a system is uncertain about a user’s intentions, it should be able to engage in an efficient dialog with the user…',w:'Principles for mixed-initiative UI',u:'https://doi.org/10.1145/302979.303030'},
laurel:{kind:'book',t:'Computers as Theatre',sub:'Second edition',a:'Brenda Laurel',y:'2014',v:'Addison-Wesley',q:'…much more like plays in which they were characters than computers on which they ran programs.',w:'Preface, p. xvii',u:''}
};
var cites=document.querySelectorAll('.cite[data-ref]');if(!cites.length)return;
var tip=document.createElement('div');tip.className='cite-tip';tip.setAttribute('role','tooltip');document.body.appendChild(tip);
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function cover(r,k){
  if(r.img)return '<img class="ct-img" src="'+esc(r.img)+'" alt="">';
  if(r.kind==='book')return '<div class="ct-cover ct-book"><b>'+esc(r.t)+'</b>'+(r.sub?'<i>'+esc(r.sub)+'</i>':'')+'<span>'+esc(r.a)+'</span></div>';
  return '<div class="ct-cover ct-paper"><small>'+esc(r.v)+'</small><b>'+esc(r.t)+'</b><span>'+esc(r.a)+'</span><s></s><s></s><s></s><s></s><s></s></div>';
}
function fill(k){var r=R[k];if(!r)return false;
  tip.innerHTML=cover(r,k)+'<div class="ct-txt"><div class="ct-src">'+esc(r.a)+' ('+esc(r.y)+') · '+esc(r.v)+'</div>'+
  '<div class="ct-lab">Original sentence</div><blockquote>“<mark>'+esc(r.q)+'</mark>”</blockquote><div class="ct-where">'+esc(r.w)+'</div></div>';
  return true}
var cur=null,mx=0,my=0;
function place(){var w=tip.offsetWidth,h=tip.offsetHeight,vw=innerWidth,vh=innerHeight;
  var x=mx+18,y=my+20;if(x+w>vw-10)x=Math.max(10,mx-w-18);if(y+h>vh-10)y=Math.max(10,my-h-16);
  tip.style.transform='translate('+x+'px,'+y+'px)'}
function show(el,e){var k=el.getAttribute('data-ref');if(cur!==k){if(!fill(k))return;cur=k}
  if(e){mx=e.clientX;my=e.clientY}else{var b=el.getBoundingClientRect();mx=b.left;my=b.bottom}
  tip.classList.add('on');place()}
function hide(){tip.classList.remove('on');cur=null}
var touch=matchMedia('(hover:none)').matches;
cites.forEach(function(el){el.tabIndex=0;
  el.addEventListener('mouseenter',function(e){if(!touch)show(el,e)});
  el.addEventListener('mousemove',function(e){if(!touch){mx=e.clientX;my=e.clientY;place()}});
  el.addEventListener('mouseleave',function(){if(!touch)hide()});
  el.addEventListener('focus',function(){show(el)});el.addEventListener('blur',hide);
  el.addEventListener('click',function(e){if(touch){e.stopPropagation();if(tip.classList.contains('on')&&cur===el.getAttribute('data-ref'))hide();else show(el)}});
});
document.addEventListener('click',function(){if(touch)hide()});
addEventListener('scroll',function(){if(touch||tip.classList.contains('on'))hide()},{passive:true});
})();
