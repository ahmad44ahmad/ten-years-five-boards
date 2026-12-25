/* fit-stage */
(function(){
 var W=1560,H=900,Q='screen and (max-width:1023px), screen and (orientation:portrait), screen and (max-height:500px) and (pointer:coarse)',paper=matchMedia('print');
 function fit(){
  var r=document.documentElement,b=document.body;if(!b)return;
  if(matchMedia(Q).matches||!innerWidth||!innerHeight){r.classList.remove('fit');b.style.transform='';window.__K=1;return}
  r.classList.add('fit');
  var k=paper.matches?1:Math.min(innerWidth/W,innerHeight/H),x=(innerWidth-W*k)/2,y=(innerHeight-H*k)/2;
  b.style.transform='translate('+x+'px,'+y+'px) scale('+k+')';window.__K=k;
 }
 fit();
 var t=document.getElementById('tip');if(t)document.documentElement.appendChild(t);
 addEventListener('resize',fit);
 /* every part of Q asks for a screen: on paper the page is the stage, at its own size, from any window */
 paper.addEventListener('change',fit);
})();
