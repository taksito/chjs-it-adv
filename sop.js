'use strict';
// Draw Scratch blocks (English source → 繁體中文) with scratchblocks; leave the text if the library is unavailable.
(function(){
  if(!window.scratchblocks) return;
  var zh = scratchblocks.allLanguages && (scratchblocks.allLanguages.zh_tw || scratchblocks.allLanguages['zh-tw']);
  document.querySelectorAll('pre.blocks').forEach(function(pre){
    try{
      var doc = scratchblocks.parse(pre.textContent, {languages:['en']});
      if(zh) doc.translate(zh);
      var svg = scratchblocks.render(doc, {style:'scratch3', scale:0.7});
      var box = document.createElement('div'); box.className='blocks-svg'; box.appendChild(svg);
      pre.replaceWith(box);
    }catch(e){ console.error('scratchblocks', e); }
  });
})();
