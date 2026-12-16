/* Teacher samples stay in the dedicated teacher demo archive. */
(()=>{
 const C=window.JW5,D=window.JW5Data;
 window.JW5Demo=step=>{
 const s=C.fresh(731);
 if(step===0){s.step=0;return s;}
 s.gate={passed:true,attempted:true,bypassed:false,attempts:1,answers:{},wrongIndices:[],returnStep:null,returnTableId:null,passedAt:Date.now(),bypassedAt:null,demoBypass:true};
 C.ensureGate(s);
 s.started=Date.now();
 s.prediction={angle:'事故频数',causes:['汽车事故最多'],text:'教师演示样例：先凭直觉预测车型、隔离与后果，再查原表。'};
 if(step>1)C.seal(s);
 if(step>2){D.tables.forEach(t=>C.stamp(s,t.id,{coverage:t.coverage,scope:t.scope}));s.charts['12']={kind:'excel',image:'assets/teacher-excel-demo.svg',source:'12',title:'教师演示样例图 · 事故形态',note:'课堂示例，学生需上传自己的Excel成图',demo:true};const b=C.caseBoard(s);b.cards=[{key:'chart:12',x:0,y:0},{key:'05',x:1,y:0}];b.coordinateVersion=1;}
 if(step>3){C.canvasConnect(s,'chart:12','05');C.caseBoard(s).reasoning='教师演示样例：两表口径不同，先核对范围；边际数据不能证明两类事故在同一个案重合。';s.reasoning=C.caseBoard(s).reasoning;}
 if(step>4){D.yoy.forEach((y,i)=>C.calc(s,y.metric,[130,46,199,854523][i]));s.interpretation='教师演示样例：四指标方向背离，需继续查证机理。';}
 if(step>5){s.torn=true;s.reflection='教师演示样例：频数与后果应分别核对。';s.suggestion='教师演示样例：核查重点路段设施与同期暴露量，跟踪措施效果。';C.submit(s);}
 s.step=Math.min(step,5);return s;
 };
})();
