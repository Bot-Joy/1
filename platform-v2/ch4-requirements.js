/* Project-four coursework requirements. The source supplies no site data or standard excerpts. */
(function(global){
  'use strict';
  global.DAOAN_CH4_REQUIREMENTS={
    version:'project4-integrated-analysis-20261217',
    source:{name:'项目作业4要求.docx',url:'assets/ch4/project4-requirements.docx',sha256:'e01155c72baaed67ceff213b412574726528be4b162e7919eafa51b738980729'},
    analysisPrompt:'从平面交叉口类型、平面交叉交角、交通标志标线、渠化设计、交通控制、视距及照明等方面梳理该信号交叉口的安全隐患，标注隐患对应的课程知识点与规范条款，并说明事故诱发机理。',
    scope:'选取重庆市主城区内某一信号交叉口，调查几何参数、交通标志标线和交通管控设施，对照相关国家规范，量化现状安全缺陷。',
    report:'撰写图文并茂的报告文档，无字数要求。报告列出具体位置与参考国家标准，说明隐患、课程知识点、规范条款和事故诱发机理。',
    topics:[
      {id:'type',label:'平面交叉口类型',hint:'识别交叉口形式、进口道和交通组织；说明类型与冲突特征的关系。'},
      {id:'angle',label:'平面交叉交角',hint:'调查交角与来向关系，核对适用规范；记录数值、单位和资料来源。'},
      {id:'signs',label:'交通标志标线',hint:'核对位置、可见性、连续性和信息一致性，记录设施照片或图纸依据。'},
      {id:'channel',label:'渠化设计',hint:'调查车道、导流岛、转弯路径和行人等待空间，分析冲突与引导。'},
      {id:'control',label:'交通控制',hint:'调查管控设施、信号相位及配时，区分现场记录与推断。'},
      {id:'sight',label:'视距',hint:'检查遮挡与可用视距，对照适用条件说明量化差距。'},
      {id:'lighting',label:'照明',hint:'核对夜间照明、明暗过渡和重点冲突区可见性；未获夜景或测量时标注待核。'}
    ],
    gaps:['真实信号交叉口的具体位置与现场调查记录由学生选点后补充。','现场照片、几何参数、交通组成、信号相位及照明测量资料尚未提供；当前静态图仅为示意。','参考国家标准的正式名称、版本、条款与原文需自行核验，文档未提供标准清单或数值阈值。'],
    // A starting perspective for each teaching pin; students may change its analysis topic.
    pinTopics:{L1:'sight',L2:'angle',L3:'lighting',H1:'control',H2:'control',A1:'signs',A2:'channel',C1:'type',C2:'angle'}
  };
})(window);
