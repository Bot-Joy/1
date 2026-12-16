/* Chapter five: teaching substitutes, never annual-report data. */
(() => {
 const label='教学示例·待替换',version='six-stage-2026-12-14';
 const metrics={accidents:{label:'事故起数',unit:'起'},deaths:{label:'死亡人数',unit:'人'},injuries:{label:'受伤人数',unit:'人'},loss:{label:'直接财产损失',unit:'万元'}};
 const total={accidents:100000,deaths:10000,injuries:150000,loss:100000};
 const titles=['事故主要原因','机动车事故主要原因','事故形态','多车形态细分','单车形态细分','季度分布','星期分布','小时分布','各省统计','道路类型','行政等级','地形','四项指标同比','路面类型','照明能见度','交通控制方式','肇事交通方式','机动车使用性质','驾驶人驾龄','肇事人年龄性别','伤亡人员交通方式'];
 const row=(id,name,v)=>({id,name,values:Object.fromEntries(Object.keys(metrics).map((m,i)=>[m,v[i]]))});
 const tables=titles.map((title,i)=>{
  const n=i+1,id=String(n).padStart(2,'0'),subset=[2,4,5,18,19,20,21].includes(n),flash=[6,8,9,15].includes(n);
  const rows=n===1?[row('speed','超速原因',[3140,569,5000,3000]),row('other','其他原因',[96860,9431,145000,97000])]:n===3?[row('side','侧面碰撞',[41680,3004,60000,20000]),row('fall','坠车',[410,394,600,800]),row('other','其他形态',[57910,6602,89400,79200])]:n===13?[row('current','2025年',[105,24,110,80])]:[row('sample',subset?'该分类示例子集':'该分类示例项',[22000,2200,33000,22000]),row('remainder','其余对象',[subset?58000:78000,subset?5800:7800,subset?87000:117000,subset?58000:78000])];
  const kind=n===13?'无误':['无误','百分数换算','统计口径混用','子集冒充总体'][(n-1)%4];
  return {id,title,rows,meta:{source:'第五关替代原表 图'+id+'（内部教学构造）',year:2025,region:'虚构教学区域',coverage:flash?'快报':'全项',scope:subset?'子集':'总量',population:n===13?'table13-small':'road-large',parentPopulation:n===13?'表13独立小样本':'全部道路事故',object:subset?'全部道路事故中的指定分类对象':'全部道路事故',denominator:n===13?{accidents:null,deaths:null,injuries:null,loss:null}:total,version,comparability:n===13?'独立小样本':flash?'快报样本':'同年全项边际分布',grain:'边际汇总，无个案配对记录',units:metrics},audit:{kind,basis:kind==='百分数换算'?'C':kind==='统计口径混用'?'D':kind==='子集冒充总体'?'B':'A',problem:kind!=='无误',text:kind==='百分数换算'?'待审批注：构成比0.22应记为0.22%。':kind==='统计口径混用'?'待审批注：同年快报90起，全项100起，因此同比增长约11.1%。':kind==='子集冒充总体'?'待审批注：机动车事故80起，所以全部道路事故就是80起。':'待审批注：本表为'+(flash?'快报':'全项')+'、'+(subset?'子集':'总量')+'，事故起数单位为起。'}};
 });
 const readingRows=[{table:'03',row:'side'},{table:'03',row:'fall'},{table:'01',row:'speed'}];
 const derived=[
 {id:'sideAcc',label:'侧面碰撞事故占比',value:41.68,unit:'%',denominator:'100000起'},
 {id:'sideDeath',label:'侧面碰撞死亡占比',value:30.04,unit:'%',denominator:'10000人'},
 {id:'fallAcc',label:'坠车事故占比',value:.41,unit:'%',denominator:'100000起'},
 {id:'fallRate',label:'坠车单起死亡人数',value:.96,unit:'人/起',denominator:'410起'},
 {id:'speedAcc',label:'超速事故占比（0.0314换算）',value:3.14,unit:'%',denominator:'100000起'},
 {id:'speedDeath',label:'超速死亡占比（0.0569换算）',value:5.69,unit:'%',denominator:'10000人'}];
 const yoy=Object.keys(metrics).map((metric,i)=>({metric,current:[105,24,110,80][i],rate:[5,20,10,-20][i],base:[100,20,100,100][i]}));
 const table=id=>window.JianwangData.tables.find(t=>t.id===id),cell=(id,r,m)=>table(id)?.rows.find(v=>v.id===r)?.values[m];
 window.JianwangData={label,version,metrics,total,tables,table,cell,readingRows,derived,yoy};
})();
