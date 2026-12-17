/* Loaded only for an authenticated teacher preview, isolated from student archives. */
(()=>{
  const C=window.JW5,D=window.JW5Data;
  window.JW5Demo=(step)=>{
    const s=C.fresh(731);s.prediction={angle:'事故频数',causes:['分心驾驶'],text:'教师演示样例：我猜分心驾驶较常见，想以全项事故起数核对。'};
    if(step>1)C.seal(s);
    if(step>2)D.tables.forEach(t=>C.stamp(s,t.id,{coverage:t.coverage,scope:t.scope,kind:D.audit(t,s.seed).kind}));
    if(step>2)C.chart(s,'03',{metric:'deaths',type:'bar'});
    if(step>3){C.connect(s,'03','10');s.reasoning='教师演示样例：坠车单起后果较重；不同边际表不能证明坠车位于普通公路，仍需个案交叉记录。';}
    if(step>4){D.yoy.forEach(y=>C.calc(s,y.metric,String(y.current/(1+y.rate/100))));s.interpretation='教师演示样例：财损下降与死伤上升并存，仍需伤害严重度与价格口径等资料解释。';}
    if(step>5){s.torn=true;s.reflection='教师演示样例：原猜测需按事故频数与后果严重度分别复核，现有证据不能直接证明成因。';s.suggestion='教师演示样例：对高后果路段先核查防护设施，记录整改前后同期暴露量与伤亡，再评估。';C.submit(s);}
    s.step=Math.min(step,5);return s;
  };
})();
