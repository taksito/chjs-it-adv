/* Teaching simulator: inputs are supplied manually, never from a camera. */
(function (root) {
  'use strict';
  const names = {1:'課本',2:'水杯',3:'手機'};
  function initial() { return {phase:'準備',candidate:-1,count:0,pending:-1,blank:0,retry:false,round:1,records:[],hint:'按「開始／重新開始」，再選擇模擬標籤。'}; }
  function transition(previous, event) {
    const s = {...previous, records:previous.records.map(r=>({...r}))};
    const clear = () => {s.candidate=-1;s.count=0;s.pending=-1;s.blank=0;s.retry=false;};
    if(event.type==='START') { const n=initial();n.phase='辨識';n.hint='請選擇 1、2 或 3，再按「讀一次」。';return n; }
    if(event.type==='RETRY' && s.phase==='審核') {s.retry=true;s.hint='已要求重新辨識；下一次讀取先作廢待存結果。';return s;}
    if(event.type==='FINISH') {
      if(s.phase==='辨識' && s.count===0){s.phase='結語';s.hint='本輪操作結束，以下統計只使用正式紀錄。';}
      else if(s.phase!=='結語'){s.hint='請先完成移除記錄；若尚未滿五次，先讀取空白 0 取消累計。';}
      return s;
    }
    if(event.type==='ROUND') {
      if(s.phase==='辨識' && s.count===0){s.round+=1;s.hint='已進入第 '+s.round+' 輪，保留先前紀錄。';}
      else{s.hint='請先完成目前操作，再切換輪次。';}
      return s;
    }
    if(event.type!=='SAMPLE' || !['辨識','審核'].includes(s.phase)) return s;
    if(s.retry){clear();s.phase='辨識';s.hint='舊結果已作廢，請重新讀取圖卡五次。';return s;}
    const value=event.value;
    const card=Number.isInteger(value) && Object.hasOwn(names,value);
    if(s.phase==='辨識'){
      if(!card){s.candidate=-1;s.count=0;s.hint=value===0?'空白 0：等待圖卡，不新增紀錄。':'未知結果：清除連續次數，不當作空白。';return s;}
      if(value===s.candidate){s.count+=1;}else{s.candidate=value;s.count=1;}
      s.hint='辨識 '+value+'（'+names[value]+'），連續 '+s.count+' / 5。';
      if(s.count>=5){s.pending=value;s.blank=0;s.phase='審核';s.hint='結果：'+names[value]+'。可重新辨識；接受結果請移除並讀取空白 0 三次。';}
      return s;
    }
    if(value===0){
      s.blank+=1;s.hint='空白穩定檢查 '+s.blank+' / 3，待存編號仍為 '+s.pending+'。';
      if(s.blank>=3){const saved=s.pending;s.records.push({id:s.records.length+1,label:saved,round:s.round});clear();s.phase='辨識';s.hint='已記錄 '+names[saved]+' 一次，請放下一張圖卡。';}
    }else{
      s.blank=0;s.hint=card&&value!==s.pending?'直接換卡不視為移除，請先回到空白 0。':'待存結果保持不變，等待移除；需要修正請按重新辨識。';
    }
    return s;
  }
  const api={initial,transition,names};
  if(typeof module!=='undefined' && module.exports) module.exports=api;
  else root.RecognitionLesson=api;
  if(typeof document==='undefined' || !document.getElementById('recognition-demo')) return;
  let state=initial();
  const el=id=>document.getElementById(id);
  function dispatch(event){state=transition(state,event);render();}
  function svgNode(name,attrs={},text){const n=document.createElementNS('http://www.w3.org/2000/svg',name);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));if(text!==undefined)n.textContent=text;return n;}
  function render(){
    el('demo-phase').textContent=state.phase;el('demo-count').textContent=state.count+' / 5';el('demo-pending').textContent=state.pending<1?'尚無':state.pending+' · '+names[state.pending];el('demo-blank').textContent=state.blank+' / 3';el('demo-round').textContent=state.round;el('demo-hint').textContent=state.hint;
    const active=['辨識','審核'].includes(state.phase);
    el('demo-step').disabled=!active;el('demo-five').disabled=state.phase!=='辨識';el('demo-retry').disabled=state.phase!=='審核';el('demo-round-next').disabled=state.phase!=='辨識'||state.count!==0;el('demo-finish').disabled=!active;
    const rows=el('demo-records');rows.replaceChildren();
    if(!state.records.length){const row=document.createElement('tr');const cell=document.createElement('td');cell.colSpan=4;cell.textContent='尚無正式紀錄。';row.append(cell);rows.append(row);}
    state.records.forEach(r=>{const row=document.createElement('tr');[r.id,r.label,names[r.label],r.round].forEach(v=>{const cell=document.createElement('td');cell.textContent=v;row.append(cell);});rows.append(row);});
    const bars=el('demo-bars');bars.replaceChildren();const counts={1:0,2:0,3:0};state.records.forEach(r=>counts[r.label]++);const max=Math.max(1,...Object.values(counts));
    Object.entries(names).forEach(([key,name])=>{const row=document.createElement('div');row.className='demo-bar-row';const label=document.createElement('span');label.textContent=name;const track=document.createElement('span');track.className='demo-bar-track';const bar=document.createElement('span');bar.style.width=counts[key]/max*100+'%';track.append(bar);const count=document.createElement('b');count.textContent=counts[key];row.append(label,track,count);bars.append(row);});
    const graph=el('demo-line');graph.replaceChildren();const rounds=Array.from({length:state.round},(_,i)=>state.records.filter(r=>r.round===i+1).length);const high=Math.max(1,...rounds);graph.append(svgNode('path',{d:'M 42 18 V 165 H 390',stroke:'#85968d',fill:'none'}));
    graph.append(svgNode('text',{x:5,y:18,'font-size':12,fill:'#526a70'},'筆數'));
    const points=rounds.map((v,i)=>[rounds.length===1?210:60+i*310/(rounds.length-1),155-v/high*115]);
    if(points.length>1)graph.append(svgNode('polyline',{points:points.map(p=>p.join(',')).join(' '),stroke:'#b95319','stroke-width':3,fill:'none'}));
    points.forEach(([x,y],i)=>{graph.append(svgNode('circle',{cx:x,cy:y,r:5,fill:'#b95319'}));graph.append(svgNode('text',{x,y:y-12,'text-anchor':'middle','font-size':14,fill:'#182f37'},rounds[i]));graph.append(svgNode('text',{x,y:188,'text-anchor':'middle','font-size':12,fill:'#526a70'},'第 '+(i+1)+' 輪'));});
    el('demo-summary').textContent=state.records.length?'共記錄 '+state.records.length+' 筆。'+Object.entries(names).map(([id,name])=>name+' '+counts[id]+' 筆').join('、')+'。可依實際情境補上建議。':'目前沒有資料，先完成一次「辨識 → 預覽 → 移除」再觀察統計。';
  }
  el('demo-start').addEventListener('click',()=>dispatch({type:'START'}));
  el('demo-step').addEventListener('click',()=>dispatch({type:'SAMPLE',value:Number(el('demo-label').value)}));
  el('demo-five').addEventListener('click',()=>{const value=Number(el('demo-label').value);for(let i=0;i<5;i++)state=transition(state,{type:'SAMPLE',value});render();});
  el('demo-retry').addEventListener('click',()=>dispatch({type:'RETRY'}));
  el('demo-round-next').addEventListener('click',()=>dispatch({type:'ROUND'}));
  el('demo-finish').addEventListener('click',()=>dispatch({type:'FINISH'}));
  render();
})(typeof window!=='undefined'?window:globalThis);
