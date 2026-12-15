/* Diwilo Sitio Web — motor de animaciones (sin dependencias). Cargar al final del <body>.
   Atributos: data-an="fade-up" [data-an-d=".2"] · data-an-stagger="fade-up" (hijos escalonados)
   data-count="1928" [data-suffix="+"] · data-type="texto" · data-words · data-parallax=".2" · data-tilt · data-magnet
   .an-progress (barra de lectura) · [data-shrink] (encabezado que se encoge) */
(function(){
 var d=document,root=d.documentElement,rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 root.classList.add('js');
 var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;
  var el=e.target;el.classList.add('in');io.unobserve(el);
  if(el.hasAttribute('data-count'))contar(el);if(el.hasAttribute('data-type'))escribir(el)})},{threshold:.15});
 function contar(el){var to=parseFloat(el.dataset.count),suf=el.dataset.suffix||'',t0=null,dur=1600;
  if(rm){el.textContent=to.toLocaleString('es-CO')+suf;return}
  (function f(t){if(!t0)t0=t;var k=Math.min((t-t0)/dur,1),v=Math.round(to*(1-Math.pow(1-k,3)));
   el.textContent=v.toLocaleString('es-CO')+suf;if(k<1)requestAnimationFrame(f)})(performance.now())}
 function escribir(el){var s=el.dataset.type;if(rm){el.textContent=s;return}el.textContent='';el.classList.add('an-caret');var i=0;
  (function n(){el.textContent=s.slice(0,++i);if(i<s.length)setTimeout(n,45)})()}
 function init(scope){scope=scope||d;
  scope.querySelectorAll('[data-words]').forEach(function(el){if(el.dataset.done)return;el.dataset.done=1;
   el.innerHTML=el.textContent.trim().split(/\s+/).map(function(w,i){return '<span data-an="fade-up" style="display:inline-block;--an-d:'+(i*.07)+'s">'+w+'&nbsp;</span>'}).join('')});
  scope.querySelectorAll('[data-an-stagger]').forEach(function(g){Array.prototype.forEach.call(g.children,function(c,i){
   if(!c.hasAttribute('data-an'))c.setAttribute('data-an',g.dataset.anStagger||'fade-up');c.style.setProperty('--an-d',(i*.09)+'s')})});
  scope.querySelectorAll('[data-an-d]').forEach(function(el){el.style.setProperty('--an-d',el.dataset.anD+'s')});
  scope.querySelectorAll('[data-an],[data-count],[data-type],.grow-x').forEach(function(el){io.observe(el)})}
 init();
 var par=[].slice.call(d.querySelectorAll('[data-parallax]')),prog=d.querySelector('.an-progress'),shr=d.querySelector('[data-shrink]');
 function onscroll(){var y=scrollY;
  if(!rm)par.forEach(function(el){el.style.transform='translate3d(0,'+(y*parseFloat(el.dataset.parallax)*-1)+'px,0)'});
  if(prog)prog.style.width=(y/(root.scrollHeight-innerHeight)*100)+'%';
  if(shr)shr.classList.toggle('shrunk',y>40)}
 addEventListener('scroll',onscroll,{passive:true});onscroll();
 if(!rm){
  d.querySelectorAll('[data-tilt]').forEach(function(el){el.addEventListener('mousemove',function(e){var r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
   el.style.transform='perspective(700px) rotateY('+x*14+'deg) rotateX('+(-y*14)+'deg) scale(1.03)'});el.addEventListener('mouseleave',function(){el.style.transform=''})});
  d.querySelectorAll('[data-magnet]').forEach(function(el){el.addEventListener('mousemove',function(e){var r=el.getBoundingClientRect();
   el.style.transform='translate('+(e.clientX-r.left-r.width/2)*.3+'px,'+(e.clientY-r.top-r.height/2)*.4+'px)'});el.addEventListener('mouseleave',function(){el.style.transform=''})})}
 window.DwAnim={init:init,replay:function(el){el.classList.remove('in');void el.offsetWidth;el.classList.add('in')}};
})();
