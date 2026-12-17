#!/usr/bin/env python3
"""Deterministic parser for all 6 chapters x 5 = 30 real Gate Capability Quiz questions.

Source: 门槛能力测试题(1).docx
Outputs:
  - platform-v2/assets/gate-quiz-bank.json
  - platform-v2/gate-quiz-bank.js (window.DAOAN_GATE_QUIZ_BANK)

Guarantees:
  - 100% verbatim stem, A/B/C/D options, answer letter, and explanation from source .docx.
  - Built-in round-trip integrity check asserting all 217 non-empty paragraphs are consumed
    and every question matches the source document verbatim.
  - Includes gentle, non-spoiler directional hints (hint) for retry UX without leaking answers.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from typing import Any, Dict, List

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DOCX = Path(
    "/Users/pm/Library/Containers/com.tencent.xinWeChat/Data/Documents/"
    "xwechat_files/wxid_gqlvfbq0k9kx21_1074/temp/drag/门槛能力测试题(1).docx"
)
OUT_JSON = ROOT / "platform-v2/assets/gate-quiz-bank.json"
OUT_JS = ROOT / "platform-v2/gate-quiz-bank.js"

CHAPTER_META = {
    "关卡一": {"id": 1, "vol": "卷一", "root": "眼看喜"},
    "关卡二": {"id": 2, "vol": "卷二", "root": "耳听怒"},
    "关卡三": {"id": 3, "vol": "卷三", "root": "鼻嗅爱"},
    "关卡四": {"id": 4, "vol": "卷四", "root": "舌尝思"},
    "关卡五": {"id": 5, "vol": "卷五", "root": "身本忧"},
    "关卡六": {"id": 6, "vol": "卷六", "root": "意见欲"},
}

# Gentle, non-spoiler directional hints shown ONLY after a student misses a question and retries.
# Strictly avoids mentioning option letters or quoting the correct option verbatim.
NON_SPOILER_HINTS: Dict[str, str] = {
    "ch1-q1": "再辨析「绝对零事故」与「可控水平、相对动态」两类表述的工程实质。",
    "ch1-q2": "回想跨国横向对比时，用来消除人口与车辆体量差异的最常用两类相对率。",
    "ch1-q3": "对照世卫组织统计中「中低收入国家事故占比」与「弱势道路使用者占比」的数据方向。",
    "ch1-q4": "核对我国高速公路与普通公路的单位里程事故率对比，以及责任主体年龄与弱势群体趋势。",
    "ch1-q5": "回忆道路交通安全「5E」学科对应的五个英文维度（法规、工程、教育、环境、能源）。",
    "ch2-q1": "思考车速升高时动视力相较静视力的变化趋势与大致降幅。",
    "ch2-q2": "回想驾驶人从接收外界刺激到作出操作反应的三阶段闭环信息处理模型。",
    "ch2-q3": "区分从众、侥幸、逆反与省能等典型行人心理的具体表现。",
    "ch2-q4": "结合两轮骑行者在交叉口、混行路段的行为特点与防护薄弱点再做辨析。",
    "ch2-q5": "审视电动自行车安全治理对策的工程与管理合理性，排除明显极端或失衡的表述。",
    "ch3-q1": "按「事故前预防（主动）」与「碰撞后减轻伤害（被动）」的时序划分逐项核对。",
    "ch3-q2": "对照毫米波雷达、激光雷达、摄像头等传感器的感知机理与各自优劣势。",
    "ch3-q3": "区分「仅发出声光提示」的预警功能与「直接介入制动/转向」的主动干预功能。",
    "ch3-q4": "对照 GB/T 40429—2021 驾驶自动化分级，辨析组合驾驶辅助与自动驾驶的责任边界。",
    "ch3-q5": "回顾当前国内高阶智驾在感知架构与端到端演进上的主流技术路线。",
    "ch4-q1": "结合交叉口车流交织、冲突集中等特点，再评估其在路网事故中的占比与地位。",
    "ch4-q2": "注意题干问的是「说法错误」的一项，逐条核对平面交叉口几何设计原则。",
    "ch4-q3": "区分交叉口分流点、合流点与交叉冲突点的危险程度差异。",
    "ch4-q4": "核对视距改善、照明设置与夜间/交叉口事故风险降低之间的对应关系。",
    "ch4-q5": "区分「几何线形/标志标线」与「信号配时、相位控制等交通管控设施」的类别边界。",
    "ch5-q1": "回想道路交通事故统计中最基础的四项总量指标（起数、死亡、受伤、经济损失）。",
    "ch5-q2": "对照综合事故率（死亡系数）的定义与计算侧重，辨析其反映的事故严重程度含义。",
    "ch5-q3": "回顾排列图（巴雷特曲线）ABC 分类法中主要原因 A 类对应的累计频率阈值。",
    "ch5-q4": "区分反映「时间演变」的动态指标与反映「比重/强度/绝对量」的静态或相对指标。",
    "ch5-q5": "结合通勤出行集中与车流高峰的昼夜规律，核对早晚两个事故高峰时段。",
    "ch6-q1": "按安全审计「组建队伍→收集资料→开工→分析→考察→报告」的先后逻辑核对排序。",
    "ch6-q2": "紧扣题干「建成后运营期路段」，对应安全审计五个阶段的末期阶段。",
    "ch6-q3": "结合运行速度检验对连续路段车速波动及实驾体验的要求再做判断。",
    "ch6-q4": "核对路面平整度监控指标 Prd 三个数值区间对应的「优良 / 合格 / 低劣」等级。",
    "ch6-q5": "注意题干问的是「说法错误」的一项，审视路侧标志支撑设置的规范要求。",
}

CHAPTER_RE = re.compile(r"^(关卡[一二三四五六])[：:]\s*(.+)$")
STEM_RE = re.compile(r"^(\d+)\s*[.、]\s*(.+)$")
OPT_RE = re.compile(r"^([A-D])\s*[.、]\s*(.+)$")
ANS_RE = re.compile(r"^答案[：:]\s*([A-D])$")
EXP_RE = re.compile(r"^解析[：:]\s*(.+)$")


def read_docx_paragraphs(docx_path: Path) -> List[str]:
    if not docx_path.is_file():
        raise FileNotFoundError(f"Source docx not found: {docx_path}")
    with zipfile.ZipFile(docx_path) as zf:
        xml_bytes = zf.read("word/document.xml")
    root = ET.fromstring(xml_bytes)
    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    lines: List[str] = []
    for p in root.findall(".//w:p", ns):
        txt = "".join(t.text for t in p.findall(".//w:t", ns) if t.text).strip()
        if txt:
            lines.append(txt)
    return lines


def parse_quiz_bank(docx_path: Path) -> Dict[str, Any]:
    lines = read_docx_paragraphs(docx_path)
    if not lines or lines[0] != "门槛能力测试题":
        raise ValueError(f"Unexpected document title: {lines[0] if lines else '<empty>'}")

    idx = 1
    chapters: List[Dict[str, Any]] = []
    consumed = 1

    while idx < len(lines):
        m_ch = CHAPTER_RE.match(lines[idx])
        if not m_ch:
            raise ValueError(f"Expected chapter header at line {idx}: {lines[idx]!r}")
        ch_label, ch_title = m_ch.group(1), m_ch.group(2).strip()
        meta = CHAPTER_META.get(ch_label)
        if not meta:
            raise ValueError(f"Unknown chapter label: {ch_label!r}")
        idx += 1
        consumed += 1

        questions: List[Dict[str, Any]] = []
        while idx < len(lines) and not CHAPTER_RE.match(lines[idx]):
            raw_stem = lines[idx]
            m_stem = STEM_RE.match(raw_stem)
            if not m_stem:
                raise ValueError(f"Expected numbered stem at line {idx}: {raw_stem!r}")
            q_num = int(m_stem.group(1))
            stem_text = m_stem.group(2)
            idx += 1
            consumed += 1

            options: List[Dict[str, str]] = []
            for expected_letter in ("A", "B", "C", "D"):
                if idx >= len(lines):
                    raise ValueError(f"Unexpected EOF while reading option {expected_letter} for {ch_label} Q{q_num}")
                raw_opt = lines[idx]
                m_opt = OPT_RE.match(raw_opt)
                if not m_opt or m_opt.group(1) != expected_letter:
                    raise ValueError(f"Expected option {expected_letter} at line {idx}, got: {raw_opt!r}")
                options.append({
                    "key": expected_letter,
                    "text": m_opt.group(2),
                    "raw": raw_opt,
                })
                idx += 1
                consumed += 1

            if idx >= len(lines):
                raise ValueError(f"Unexpected EOF while reading answer for {ch_label} Q{q_num}")
            raw_ans = lines[idx]
            m_ans = ANS_RE.match(raw_ans)
            if not m_ans:
                raise ValueError(f"Expected answer line at {idx}, got: {raw_ans!r}")
            ans_letter = m_ans.group(1)
            idx += 1
            consumed += 1

            if idx >= len(lines):
                raise ValueError(f"Unexpected EOF while reading explanation for {ch_label} Q{q_num}")
            raw_exp = lines[idx]
            m_exp = EXP_RE.match(raw_exp)
            if not m_exp:
                raise ValueError(f"Expected explanation line at {idx}, got: {raw_exp!r}")
            exp_text = m_exp.group(1)
            idx += 1
            consumed += 1

            qid = f"ch{meta['id']}-q{q_num}"
            questions.append({
                "id": qid,
                "index": q_num,
                "stem": stem_text,
                "rawStem": raw_stem,
                "options": options,
                "answer": ans_letter,
                "explanation": exp_text,
                "rawExplanation": raw_exp,
                "hint": NON_SPOILER_HINTS.get(qid, "请结合教材核心概念与数据口径再仔细辨析各选项。"),
            })

        if len(questions) != 5:
            raise ValueError(f"{ch_label} expected 5 questions, got {len(questions)}")

        chapters.append({
            "chapterId": meta["id"],
            "label": ch_label,
            "vol": meta["vol"],
            "title": ch_title,
            "root": meta["root"],
            "questionCount": len(questions),
            "questions": questions,
        })

    if len(chapters) != 6:
        raise ValueError(f"Expected 6 chapters, got {len(chapters)}")
    total_q = sum(len(c["questions"]) for c in chapters)
    if total_q != 30:
        raise ValueError(f"Expected 30 total questions, got {total_q}")
    if consumed != len(lines):
        raise ValueError(f"Unconsumed paragraphs: consumed={consumed}, total={len(lines)}")

    # Round-trip verbatim verification against every source paragraph
    reconstructed: List[str] = ["门槛能力测试题"]
    for ch in chapters:
        reconstructed.append(f"{ch['label']}：{ch['title']}")
        for q in ch["questions"]:
            reconstructed.append(q["rawStem"])
            for opt in q["options"]:
                reconstructed.append(opt["raw"])
            reconstructed.append(f"答案：{q['answer']}")
            reconstructed.append(q["rawExplanation"])

    if reconstructed != lines:
        for pos, (a, b) in enumerate(zip(reconstructed, lines)):
            if a != b:
                raise ValueError(f"Verbatim mismatch at paragraph {pos}:\n  reconstructed={a!r}\n  source       ={b!r}")
        raise ValueError(f"Length mismatch: {len(reconstructed)} vs {len(lines)}")

    sha256 = hashlib.sha256(docx_path.read_bytes()).hexdigest()
    return {
        "schemaVersion": "2026-12-16-gate-quiz-v1",
        "title": "门槛能力测试题",
        "sourceFilename": docx_path.name,
        "sourceSha256": sha256,
        "chapterCount": len(chapters),
        "totalQuestions": total_q,
        "verbatimParagraphCount": len(lines),
        "chapters": chapters,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Build verified 6x5=30 gate quiz bank from source docx.")
    parser.add_argument("--source", type=Path, default=DEFAULT_DOCX, help="Path to source .docx")
    parser.add_argument("--out-json", type=Path, default=OUT_JSON, help="Output JSON path")
    parser.add_argument("--out-js", type=Path, default=OUT_JS, help="Output JS path")
    args = parser.parse_args()

    bank = parse_quiz_bank(args.source)
    args.out_json.parent.mkdir(parents=True, exist_ok=True)
    args.out_js.parent.mkdir(parents=True, exist_ok=True)

    json_text = json.dumps(bank, ensure_ascii=False, indent=2) + "\n"
    args.out_json.write_text(json_text, encoding="utf-8")

    js_text = (
        "/* Auto-generated by scripts/build-gate-quiz-bank.py — 100% verbatim 6x5=30 Gate Quiz Bank. */\n"
        "(function (global) {\n"
        "  'use strict';\n"
        f"  const BANK = {json.dumps(bank, ensure_ascii=False)};\n"
        "  BANK.getChapter = function (chapterId) {\n"
        "    const id = Number(chapterId);\n"
        "    return BANK.chapters.find(c => c.chapterId === id) || null;\n"
        "  };\n"
        "  global.DAOAN_GATE_QUIZ_BANK = BANK;\n"
        "})(window);\n"
    )
    args.out_js.write_text(js_text, encoding="utf-8")

    print(
        f"[build-gate-quiz-bank] OK: {bank['chapterCount']} chapters x 5 = {bank['totalQuestions']} questions "
        f"(verbatim paragraphs={bank['verbatimParagraphCount']}, sha256={bank['sourceSha256'][:12]}...)"
    )
    print(f"  -> {args.out_json.relative_to(ROOT)}")
    print(f"  -> {args.out_js.relative_to(ROOT)}")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"[build-gate-quiz-bank] ERROR: {exc}", file=sys.stderr)
        sys.exit(1)
