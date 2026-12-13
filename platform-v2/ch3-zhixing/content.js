/* Chapter 3 teaching fixtures (v4: 6-scene single-screen flow). Replace cleanly when formal client package arrives. */
window.ZHIXING_CONTENT = {
  version: 'demo-v4-2026-12-13',
  badge: '教学演示 · 虚构教学样本，不作为真实车型性能或法规依据',
  thresholdPassMin: 3,
  thresholdQuestions: [
    {
      id: 'q1',
      dim: '功能定位',
      title: '自动紧急制动系统（AEB）在现行定位中属于什么？',
      options: ['紧急制动辅助功能', '全程自动驾驶承诺', '道路几何设计规范'],
      answer: 0,
      refAnalysis: 'AEB 属于汽车主动安全中的紧急制动辅助功能，用于在碰撞风险临近时辅助预警或制动，而非全程自动驾驶承诺，也不是道路几何设计规范。'
    },
    {
      id: 'q2',
      dim: '人机权责',
      title: '搭载城市领航辅助（属 L2 级组合驾驶辅助）时，突发接管与法律责任归属于谁？',
      options: ['完全由车企系统承担', '仍由人类驾驶员承担', '由道路养护方承担'],
      answer: 1,
      refAnalysis: '现行驾驶自动化分级下，城市领航辅助仍属 L2 级组合驾驶辅助，人类驾驶员须持续观察路况并承担突发接管义务与法定安全责任。'
    },
    {
      id: 'q3',
      dim: '适用边界',
      title: '术语「ODD（运行设计域）」的核心含义是什么？',
      options: ['车辆最高设计车速', '系统设计能够安全运行的特定工况与条件范围', '车载屏幕刷新率'],
      answer: 1,
      refAnalysis: 'ODD（Operational Design Domain，运行设计域）界定了辅助或自动驾驶系统经设计验证能够安全运行的道路、天气、光照、车速及目标物条件范围。'
    },
    {
      id: 'q4',
      dim: '感知局限',
      title: '暴雨夜面对静止的异形施工锥桶时，主动安全系统面临的主要风险是什么？',
      options: ['雨雾与反光会削弱感知置信度，存在漏触发或触发不足风险', '只要晴天测过就必然同等有效', '锥桶材质会自动触发车辆刹停'],
      answer: 0,
      refAnalysis: '暴雨夜水雾散射、湿滑路面反光叠加静止异形施工锥桶，会明显削弱视觉与雷达感知置信度，存在漏触发或制动触发不足风险。'
    }
  ],
  seals: ['夸大边界', '偷换分级', '依据不足', '基本属实'],
  claims: [
    {
      id: 'aeb',
      shortTitle: '暴雨夜AEB',
      title: '暴雨夜 AEB 宣称',
      source: '发布会宣发海报',
      quote: '全天候 120 km/h AEB 遇障必停，雨夜施工亦从容',
      xrayTitle: '照妖底片 · 试验记录与国标工况对照',
      xrayText: '试验仅在日间干燥路面常规车尾开展，无暴雨夜静止施工锥桶记录；GB/T 39901 明确规定试验工况与 ODD 边界。',
      xrayTags: ['日间干燥路面', '无雨夜锥桶记录', 'GB/T 39901 边界'],
      defaultBranch: 'boundary',
      step1Chips: [
        '缺暴雨夜 120 km/h 原始试验与重复记录',
        '样本仅含常规车尾，缺静止锥桶协议'
      ],
      step2Chips: [
        '雨雾反光削弱感知，静止锥桶超出 ODD',
        '“遇障必停”掩盖驾驶员紧急接管责任'
      ],
      step3Chips: [
        '索取第三方检验报告与适用软件版本',
        '核对随车手册 AEB 限制与失效工况'
      ],
      refSeal: '夸大边界',
      refAnalysis: '宣传将日间干燥常规车尾工况泛化为「全天候 120 km/h 遇障必停」，明显超出实测记录与 GB/T 39901 规定的试验工况与 ODD 边界。'
    },
    {
      id: 'noa',
      shortTitle: '城市NOA',
      title: '城市 NOA 话术',
      source: '直播间种草金句',
      quote: '城市领航即刻开启 L4 级智驾，上车脱手更轻松',
      xrayTitle: '照妖底片 · 分级界定与用户手册核验',
      xrayText: '现行国标下仍属 L2 级组合驾驶辅助，法律责任与突发接管义务归驾驶员，手册明示严禁脱手。',
      xrayTags: ['现行属 L2 辅助', '驾驶员负接管法责', '手册明示严禁脱手'],
      defaultBranch: 'claim',
      step1Chips: [
        '缺少 L4 官方准入公告或权威分级认证',
        '口播话术与随车用户手册条款直接冲突'
      ],
      step2Chips: [
        'L2 组合辅助须驾驶员持续监控并随时接管',
        '“脱手”话术易诱发分心与突发接管延迟'
      ],
      step3Chips: [
        '核对正式车型公告与手册分级定义页',
        '留存直播时间码与官方手册版本对照'
      ],
      refSeal: '偷换分级',
      refAnalysis: '将现行国标下的 L2 级组合驾驶辅助包装为「L4 级智驾」并暗示脱手，属于典型的偷换自动化分级概念与弱化驾驶员法定权责。'
    },
    {
      id: 'demo',
      shortTitle: '单次演示',
      title: '单次演示外推',
      source: '宣发短视频',
      quote: '一次公开刹停演示，见证全场景主动安全实力',
      xrayTitle: '照妖底片 · 演示条件与试验协议缺项',
      xrayText: '演示片段未附车速、距离、重复次数、软件版本与完整试验协议，单次结果不可外推全工况。',
      xrayTags: ['缺车速距离参数', '无重复次数统计', '缺版本与试验协议'],
      defaultBranch: 'inquiry',
      step1Chips: [
        '缺车速、目标距离与触发时机原始参数',
        '仅单次成功片段，缺重复次数与软件版本'
      ],
      step2Chips: [
        '单一可控场地演示不可外推雨夜全场景',
        '未界定遮挡、逆光与异形目标 ODD 边界'
      ],
      step3Chips: [
        '索取完整原始试验协议与复现记录',
        '核验演示车软件与量产版本是否一致'
      ],
      refSeal: '依据不足',
      refAnalysis: '单次公开短视频缺少车速、距离、重复次数、软件版本与完整试验协议，只能描述当次演示现象，不足以支撑「全场景主动安全实力」的外推。'
    },
    {
      id: 'dms',
      shortTitle: '座舱白皮书',
      title: '座舱监测白皮书',
      source: '主动安全技术手册',
      quote: '配备电容方向盘握持检测与 DMS 视线监测，分级预警降低分心风险',
      xrayTitle: '照妖底片 · 技术手册冗余机制核查',
      xrayText: '手册写明触发条件、声光警告与最小风险策略，未承诺代替驾驶，属合理人机共驾安全冗余。',
      xrayTags: ['写明触发预警策略', '未承诺代替驾驶', '合理人机共驾冗余'],
      defaultBranch: 'evidence',
      step1Chips: [
        '手册明确握持检测与 DMS 分级预警逻辑',
        '表述克制为“降低风险”，未作绝对承诺'
      ],
      step2Chips: [
        '属人机共驾安全冗余，不代替人类驾驶',
        '墨镜、强逆光或手套握持下仍有监测局限'
      ],
      step3Chips: [
        '核对技术手册对应章节与发布版本号',
        '确认分级警告至最小风险策略完整流程'
      ],
      refSeal: '基本属实',
      refAnalysis: '该白皮书摘录来自技术手册，清晰说明触发条件、分级预警与最小风险策略，且未承诺代替人类驾驶，属于克制合理的人机共驾安全冗余表述。'
    }
  ],
  graphBranches: [
    { id: 'claim', label: '宣传宣称', desc: '高光话术与承诺', accent: '#e7c68c', side: 'left' },
    { id: 'boundary', label: '风险与 ODD 边界', desc: '雨夜与权责局限', accent: '#df8c6c', side: 'left' },
    { id: 'evidence', label: '实测与手册证据', desc: '底片与标准条款', accent: '#7bc7b7', side: 'right' },
    { id: 'inquiry', label: '三阶追问与待查', desc: '待补协议与节点', accent: '#b8a5e0', side: 'right' }
  ],
  selfCheckItems: [
    { id: 'xray', label: '已完成四条照妖核验' },
    { id: 'inquiry', label: '追问区分了依据与边界' },
    { id: 'graph', label: '图谱串联了宣称与证据' }
  ]
};
