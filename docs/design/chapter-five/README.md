# 卷五《鉴往知来·数据侦探》第一版

2026-12-13。基于实时 fetch 后的 `origin/main fbb56dc6ce673814b592a097d563ca0d6bfae6a1`，工作区 `ch5-jianwang-playable`；仅本地试玩，不发布。权威策划只读原件的归档副本见 [planning-source.md](planning-source.md)，实际实现以本说明及本次验收为准。

## 实际玩法

| 幕 | 操作与成果 | 完整性条件 |
| --- | --- | --- |
| 序·暮馆受命 | 专属暮色档案馆，展开共享实体双木轴勘数委托书；明确中性主问题、四演示表维度/指标概览与交付要求 | 个人领命 |
| 一·落笔初判 | 卷一原始雪境手绘香火、柔烟、常驻倒计时与无框三问；题边可展开中性材料概览（不遮倒计时、不露答案） | 实际300秒＋判断、理由、所需证据；封存后不可覆盖 |
| 二·开卷核数 | 四表卷柜检索、完整表头/单位/注释（次级可展开），清晰点选高亮反馈与必填用途/口径备注；证据簿点击回溯原单元格并可带入制图 | 至少两项摘录 |
| 三·落图见势 | 支持从摘录直接带入制图；先选比较关系（跨年趋势/类别比较/年内构成）再渐进展开参数；图例配颜色与线型色标，支持大图全览与数值表 | 至少两张图，各有标题与个人观察 |
| 四·联卷追因 | 承接已有图与调查对象；选择器下即时呈现上期/本期/同比与算式（含0分母/缺失边界）及乙表核验分工；完整原表为单层展开阅读、1305不裁表头；单一主推进按钮 | 两份不同表＋四项局部记录；只查完整性 |
| 五·归案立论 | 左侧并列封存初判与本案已有材料（摘录/图/联卷摘要），一键引用表号/图/算式或带入待核查事项；唯一一次整合正式结论 | 四项完整；不覆盖原判、不代写结论 |
| 六·自评呈卷 | 自动复用结论/联卷/单图切换可读大图（支持放大全览与数值表），取消重复必填总结；真实缺项逐条定位，一键自动生成并附卷；导出归底部作品菜单 | 自评记录、反思与报告附卷齐备；不查对错 |
| 终·鉴往知来 | 呈卷后才请求参考文件；按本人所选表/图/同比关联参考锚点并高亮对读；保留不可变原答、个人调查卷、修习留痕三折签 | 不可变呈卷快照；解锁卷六，不等分数 |

全部工作幕（二至终幕）配备统一紧凑的「调查与证据」「全卷行路（可展开全部8幕）」入口、深墨稳定阅读底与压暗右侧亮窗遮罩；底部状态明确显示「草稿已存 / 已呈卷封存」，低频导出与已附报告下载统一收口至底部「作品与导出」次级菜单。`inquiry.js` 独立承载完整性缺项判定、不可变已存图按 ID 同步解析与终幕参考锚点映射。

不设置前测、不展示编程页；全程个人完成。图形与算式呈现学生所选数据，不附自动结论，不以正误颜色或声音暗示答案。所有分数为 `null` 待评，展示自评20%＋双师60%＋AI20%，正式量表待补；自评文字随呈卷锁定，AI不可人工填写。

报告格式沿用卷一 `.doc,.docx,.pdf,.txt,.md,.png,.jpg,.jpeg`。附件内容及SHA-256保存在账号本机草稿，可下载；也可按当前真实调查内容生成TXT附卷。静态原型保守限4MB，浏览器存储不足会显式报错，不假报已存。导出HTML含个人原答、图表SVG、观察、数值和可追溯引用；另可导出不可变JSON快照。

## 数据边界与替换

[demo-1.0.json](demo-1.0.json) 是内部构造的四份小表，全部材料、图、导出报告均标记 **演示数据·非真实事故统计**。不是21张正式原表，没有真实地名或来源冒认。年度总量100/120/108起，死亡10/12/9人，受伤80/96/81人；天气/道路/主责车辆分类与总量一致，只有D04的2023货车受伤数主动保留缺失，不用差额回填。

包结构为 `schemaVersion/version/status/label/years/metrics/tables`；指标保存名称与单位；每表保存 `id/title/dimension/years/metrics/grain/scope/source/note/rows`；每行 `category/values[year][metric]`，零值为0，缺失为null。校验器 `JianwangData.validate` 验证元信息、唯一表号、指标单位和数值类型；`usePackage` 是版本化数据接入点，正式资料整理成此结构后替换数据包即可复用读表、制图、同比与引用玩法。

每份草稿及呈卷保存完整 `packageSnapshot` 与版本，后续换包不会让旧引用指向新数值。当前结构只接受非负计数边际表，正式原表中的新粒度/新指标应先核验单位与可比性；只有真实数据提供联合维度/空间标识/暴露量时再扩展相应玩法。不凭两个边际表拼出雨天货车、不生成黑点地图、不以相关证明原因；构成比分母不完整则为缺失，同比上期0/任一期缺失不生成百分比。

## 存档、权限与共享组件

宿主 `ch5-jianwang.js` 管理 `daoan.jianwang.platform.v1:<account>`，教师预览用独立 `preview:<teacherAccount>`，教师另开预览追加 `:trial:<id>`，学生忽略trial参数。终幕「另开教师预览」新增独立试玩卷，保留已呈卷快照。iframe拒绝未认证直访；单顶栏 `chapter-pack.js/css`、双木轴任务书 `ritual-scroll.js/css`、玄石微叩 `sfx.js` 均复用原组件。本章计时使用累计毫秒＋运行锚点，工具/首页暂停，刷新恢复；领命后至足时封签保持跨页无AI锁。

行囊法器与悬浮老猴子打开同一共享方法会话；**DeepSeek未接入，明确标记离线方法演示**。卷一镜/老猴子与卷三AI发送加入全局无AI守卫，防止卷五静思跨章借用；不改卷三门槛与玩法。宿主比对存储版本，拒绝多标签覆盖已封初判或已呈卷快照。前四章进度保持原有适配器负责；卷五仅写本章、提交后开放卷六。

这仍是静态本机原型：服务端鉴权/403封禁、服务端可信计时、真实DeepSeek、真实AI评分、正式量表、正式21表、附件对象存储与跨设备同步待补。教师预览仅修改预览命名空间，不写学生草稿。

## 美术来源

| 资产 | 来源与用途 |
| --- | --- |
| `platform-v2/ch5-jianwang/assets/archive-dusk.png` | 2026-12-13，内置 image_gen，1672×941 RGB PNG，卷五独立暮色档案馆与勘数案环境；非卷三场景复用 |
| `ch1-guanlan/assets/snow.jpg` | 已有卷一正式静思资产，主人明确指定复用；原画三炷细香与柔烟，复用原精确火星坐标轻动画 |
| `ch1-guanlan/assets/old-monkey-avatar.jpg` | 共享老猴子头像 |
| `ritual-scroll.js/css` | 共享实体任务书器物与展开动效 |

背景生图提示：`Use case: historical-scene. Production game environment background, widescreen 16:9, cinematic realistic ancient Chinese archive at dusk, dark lacquer desks, weathered wooden shelves holding rolled paper case files, soft warm sunset through lattice windows on right, subtle floating dust, deep ink blue shadows and restrained antique gold light. Main wide reading desk foreground, left and center intentionally dim open negative space for game text, right third beautifully detailed archive cabinets and a small unlit bronze desk lamp. Mature high budget Chinese myth game art, grounded materials, quiet scholarly detective atmosphere. No people, no text, no numbers, no logos, no interface, no rain, no snow. Output image for chapter five data detective archive.` 实际工具输出保留原件，项目内使用独立副本。

验收截图与实际测试结果见 [QA.md](QA.md) 及 [evidence/ch5](../evidence/ch5/)。
