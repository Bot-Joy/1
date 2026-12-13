/* Fifth-chapter program charts only. Presentation never writes the saved student artifact. */
(() => {
 const D=window.JianwangData;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const groups=c=>Object.keys(D.metrics).filter(m=>(c.data||[]).some(r=>r.metric===m));
 // Retain an exact recognizer for the original local program SVG. Arbitrary uploads are not redrawn.
 function legacySvg(c){
  const metrics=groups(c),height=100+metrics.length*180;
  let out='<svg xmlns="http://www.w3.org/2000/svg" width="880" height="'+height+'" viewBox="0 0 880 '+height+'"><rect width="880" height="'+height+'" fill="#0b2024"/><g font-family="sans-serif" fill="#eee4cf"><text x="25" y="30" font-size="22">'+esc(c.title||'学生输入数据草图')+'</text><text x="25" y="57" font-size="14">'+D.label+' · '+D.version+'</text>';
  metrics.forEach((m,g)=>{
   const rows=c.data.filter(r=>r.metric===m),max=Math.max(1,...rows.map(r=>Number(r.value)||0)),y=95+g*180;
   out+='<text x="25" y="'+y+'" font-size="17">'+D.metrics[m].label+'（'+D.metrics[m].unit+'）· 独立坐标</text>';
   rows.forEach((r,i)=>{const x=120+i*620/rows.length,h=(Number(r.value)||0)/max*95;out+='<rect x="'+x+'" y="'+(y+110-h)+'" width="60" height="'+h+'" fill="#c6a86b"/><text x="'+x+'" y="'+(y+100-h)+'" font-size="15">'+esc(r.value)+'</text><text x="'+x+'" y="'+(y+135)+'" font-size="13">图'+esc(r.table)+' '+esc(r.row)+'</text>';});
  });return out+'</g></svg>';
 }
 function svg(c){
  const metrics=groups(c),height=100+metrics.length*220;
  let out='<svg xmlns="http://www.w3.org/2000/svg" data-jianwang-layout="2" width="880" height="'+height+'" viewBox="0 0 880 '+height+'"><rect width="880" height="'+height+'" fill="#0b2024"/><g font-family="sans-serif" fill="#eee4cf"><text x="25" y="30" font-size="22">'+esc(c.title||'学生输入数据草图')+'</text><text x="25" y="57" font-size="14">'+D.label+' · '+D.version+'</text>';
  metrics.forEach((m,g)=>{
   const rows=c.data.filter(r=>r.metric===m),max=Math.max(1,...rows.map(r=>Number(r.value)||0));
   const titleY=95+g*220,plotTop=titleY+52,plotHeight=100,plotBottom=plotTop+plotHeight,band=720/rows.length,barWidth=Math.min(64,band*.45);
   out+='<g data-jianwang-panel="'+m+'"><text data-role="panel-title" x="25" y="'+titleY+'" font-size="17">'+D.metrics[m].label+'（'+D.metrics[m].unit+'）· 独立坐标</text>';
   rows.forEach((r,i)=>{
    const center=88+band*(i+.5),h=(Number(r.value)||0)/max*plotHeight,barTop=plotBottom-h;
    out+='<rect data-role="bar" x="'+(center-barWidth/2)+'" y="'+barTop+'" width="'+barWidth+'" height="'+h+'" fill="#c6a86b"/><text data-role="value" x="'+center+'" y="'+(barTop-12)+'" text-anchor="middle" font-size="15">'+esc(r.value)+'</text><text data-role="category" x="'+center+'" y="'+(plotBottom+26)+'" text-anchor="middle" font-size="13">图'+esc(r.table)+' '+esc(r.row)+'</text>';
   });
   out+='</g>';
  });return out+'</g></svg>';
 }
 function uploadedSvg(c){
  const url=c.work?.dataUrl||'';
  if(!/^data:image\/svg\+xml[;,]/i.test(url))return null;
  try{
   const comma=url.indexOf(','),header=url.slice(0,comma),body=url.slice(comma+1);
   return /;base64$/i.test(header)?new TextDecoder().decode(Uint8Array.from(atob(body),ch=>ch.charCodeAt(0))):decodeURIComponent(body);
  }catch{return null;}
 }
 function display(c){
  const text=uploadedSvg(c),current=svg(c);
  const program=text!==null&&(text===current||text===legacySvg(c));
  return {url:program?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(current):c.work?.dataUrl||'',program,redrawn:program&&text!==current};
 }
 window.JianwangCharts={svg,display};
})();
