'use strict';
const portalUrl=window.CHJS_CONFIG?.learningPortalUrl;
if(typeof portalUrl==='string'&&/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(portalUrl)){
 const a=document.getElementById('portal'); if(a){a.href=portalUrl;a.target='_blank';a.rel='noopener';a.hidden=false;document.getElementById('pending').hidden=true;}
}
const viewer=document.getElementById('viewer');
if(viewer){
 const images=[...document.querySelectorAll('.lesson-card img')];let current=0;
 const prev=document.getElementById('previous'),next=document.getElementById('next');
 function show(i){current=Math.max(0,Math.min(images.length-1,i));const image=document.getElementById('viewer-image');image.src=images[current].src;image.alt=images[current].alt;document.getElementById('counter').textContent=(current+1)+' / '+images.length;prev.disabled=current===0;next.disabled=current===images.length-1;}
 document.getElementById('present').addEventListener('click',()=>{show(0);viewer.showModal();});
 document.getElementById('print').addEventListener('click',()=>window.print());
 document.getElementById('close-viewer').addEventListener('click',()=>viewer.close());
 prev.addEventListener('click',()=>show(current-1));next.addEventListener('click',()=>show(current+1));
 viewer.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();show(current+1);}if(e.key==='ArrowLeft'){e.preventDefault();show(current-1);}});
}
