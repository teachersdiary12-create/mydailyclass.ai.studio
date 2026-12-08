#!/usr/bin/env python3
"""
PowerPoint (.pptx) to Teacher's Diary Interactive Animated JSON Converter
=========================================================================

Converts any PowerPoint (.pptx) lesson presentation into the exact JSON schema
consumed by the React + Framer Motion SlideDeckPlayer (`/admin/slides` & `/slides`).

Features:
  1. Converts EMU shape coordinates (left, top, width, height) into responsive
     percentage values (`x`, `y`, `w`, `h` from 0 to 100) for 16:9 & mobile screens.
  2. Extracts embedded images into `--assets-dir` and links them cleanly.
  3. Parses PowerPoint OOXML `<p:timing>` trees to convert entrance animations
     (`fade`, `flyIn` with `left`/`right`/`top`/`bottom`, `zoom`, `bounce`, `order`)
     AND interactive Shape Click-Triggers (`onClick` -> `trigger.targetElementIds`).
  4. Enforces light high-contrast pastel cards (`#FFFFFF` / `#FFFBEB`) with `#0F172A`
     text when shapes lack explicit light fills, while preserving explicit brand fills.
  5. Maps slides onto the 16 mandatory Bangladesh Primary Education stages (with
     Slide 2 special teacher_intro layout defaults and dynamic Slide 9.1, 9.2... practice).

Installation:
  pip install python-pptx

Usage:
  python scripts/pptx_to_slides_json.py lesson.pptx -o lesson_slides.json \\
      --assets-dir public/uploads/pptx/lesson --public-prefix /uploads/pptx/lesson \\
      --class-name "প্রথম" --subject-name "আমার বাংলা বই" --chapter-name "পাঠ ১: আমার পরিচয়"
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

try:
    from pptx import Presentation
    from pptx.enum.shapes import MSO_SHAPE_TYPE
    from pptx.util import Pt
except ImportError:
    print(
        "Error: python-pptx is required. Install with: pip install python-pptx",
        file=sys.stderr,
    )
    sys.exit(1)

NS = {
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}

MANDATORY_STAGES_16: List[Tuple[str, str, str, str]] = [
    ("greeting", "শুভেচ্ছা ও স্বাগতম", "🌺", "সবাইকে শুভেচ্ছা ও স্বাগতম!"),
    ("teacher_intro", "শিক্ষক ও পাঠ পরিচিতি", "👩‍🏫", "শিক্ষক ও পাঠ পরিচিতি"),
    ("outcomes", "শিখনফল", "🎯", "এই পাঠ শেষে শিক্ষার্থীরা যা শিখবে"),
    ("warmup", "আবেগ সৃষ্টি / শিখন পরিবেশ সৃষ্টি / বাস্তব পর্যায়", "🖼️", "আবেগ সৃষ্টি ও বাস্তব অভিজ্ঞতা"),
    ("declaration", "পাঠ ঘোষণা", "📢", "আজকের পাঠ ঘোষণা"),
    ("practice_question", "অনুশীলন — মূল প্রশ্ন", "❓", "অনুশীলন — মূল প্রশ্ন"),
    ("practice_task", "অনুশীলন — কাজ", "🛠️", "অনুশীলন — কাজ"),
    ("practice", "অনুশীলন", "📖", "পাঠ উপস্থাপন ও অনুশীলন"),
    ("individual_work", "একক কাজ", "🙋", "একক কাজ"),
    ("pair_work", "জোড়ায় কাজ", "🤝", "জোড়ায় কাজ"),
    ("group_work", "দলীয় কাজ", "👥", "দলীয় কাজ"),
    ("group_presentation", "দলীয় উপস্থাপনা", "🎤", "দলীয় উপস্থাপনা"),
    ("evaluation", "মূল্যায়ন", "📝", "মূল্যায়ন"),
    ("homework", "বাড়ির কাজ", "🏠", "বাড়ির কাজ"),
    ("thank_you", "ধন্যবাদ ও সমাপ্তি", "🙏", "ধন্যবাদ ও সমাপ্তি"),
]

STAGE_ICON_DEFAULTS: Dict[str, str] = {
    "greeting": "/allicon/people_icons/children_group.webp",
    "teacher_intro": "/allicon/people_icons/teacher.webp",
    "outcomes": "/allicon/slidetitle_icons/icon-learning_outcome.webp",
    "warmup": "/allicon/people_icons/thinking_child.webp",
    "declaration": "/allicon/slidetitle_icons/icon_lesson_decleration.webp",
    "practice_question": "/allicon/mathbook_icon/04_question_map.png",
    "practice_task": "/allicon/people_icons/task_checklist.webp",
    "practice": "/allicon/slidetitle_icons/icon_excersize.webp",
    "individual_work": "/allicon/slidetitle_icons/icon_indiv_work.webp",
    "pair_work": "/allicon/slidetitle_icons/icon_pair_work.webp",
    "group_work": "/allicon/slidetitle_icons/icon_group_work.webp",
    "group_presentation": "/allicon/slidetitle_icons/icon_present_groupwork.webp",
    "evaluation": "/allicon/slidetitle_icons/icon_assisment.webp",
    "homework": "/allicon/slidetitle_icons/icon_homw_work.webp",
    "thank_you": "/allicon/people_icons/graduate.webp",
}

DEFAULT_TEACHER_NAME = "মোঃ মোস্তফা কামাল"
DEFAULT_TEACHER_TITLE = "সহকারী শিক্ষক"
DEFAULT_TEACHER_SCHOOL = "সরকারি প্রাথমিক বিদ্যালয়"
DEFAULT_TEACHER_BADGE = "আই সি টি অ্যাম্বাসেডর"
DEFAULT_TEACHER_DISTRICT = "সাতক্ষীরা সদর, সাতক্ষীরা ।"
DEFAULT_TEACHER_WHATSAPP = "01719850874"
DEFAULT_TEACHER_BIO = (
    "মোঃ মোস্তফা কামাল (সহকারী শিক্ষক, শিকড়ী সরকারি প্রাথমিক বিদ্যালয়, "
    "সাতক্ষীরা | আইসিটি অ্যাম্বাসেডর, সাতক্ষীরা সদর)"
)
DEFAULT_SLIDE2_SUBTITLE = "আমার পরিচয় - নিজের নাম, শ্রেণি, রোল ও বিদ্যালয় বলা"
DEFAULT_SLIDE2_CHAPTER = "পাঠ ১: আমার পরিচয়"


def clamp(val: float, low: float, high: float) -> float:
    return round(max(low, min(high, val)), 1)


def rgb_to_hex(rgb: Any) -> Optional[str]:
    if rgb is None:
        return None
    try:
        return f"#{rgb[0]:02X}{rgb[1]:02X}{rgb[2]:02X}"
    except Exception:
        return None


def map_preset_to_animation(preset_id: Optional[str], subtype: Optional[str]) -> Dict[str, Any]:
    """Maps PowerPoint OOXML presetID + presetSubtype to Framer Motion preset."""
    pid = int(preset_id) if preset_id and preset_id.isdigit() else 10
    sub = int(subtype) if subtype and subtype.isdigit() else 0

    # PowerPoint Entrance Preset IDs:
    # 1 = Appear, 2 = Fly In, 10 = Fade, 14 = Float In, 20/26 = Bounce, 23/53 = Zoom/Grow
    if pid in (2, 14):
        direction_map = {1: "top", 2: "right", 4: "bottom", 8: "left"}
        return {
            "type": "flyIn",
            "direction": direction_map.get(sub, "bottom"),
            "duration": 0.45,
        }
    if pid in (23, 53, 19):
        return {"type": "zoom", "duration": 0.42}
    if pid in (20, 26):
        return {"type": "bounce", "duration": 0.55}
    return {"type": "fade", "duration": 0.4}


def parse_slide_timing_xml(
    slide_element: ET.Element,
) -> Tuple[Dict[str, Dict[str, Any]], Dict[str, List[str]]]:
    """
    Parses `<p:timing>` on a PowerPoint slide XML element.

    Returns:
      anim_by_spid: { shape_spid: { type, direction?, duration, order, initiallyHidden? } }
      triggers_by_spid: { trigger_shape_spid: [target_shape_spid, ...] }
    """
    anim_by_spid: Dict[str, Dict[str, Any]] = {}
    triggers_by_spid: Dict[str, List[str]] = {}

    timing = slide_element.find("p:timing", NS)
    if timing is None:
        return anim_by_spid, triggers_by_spid

    main_order = 0

    # Walk all <p:par> nodes to inspect click sequences vs main timeline
    for seq in timing.findall(".//p:seq", NS):
        seq_ctn = seq.find("p:cTn", NS)
        node_type = seq_ctn.attrib.get("nodeType", "") if seq_ctn is not None else ""

        # Check if this sequence starts from an interactive click trigger shape
        trigger_spid: Optional[str] = None
        if node_type == "interactiveSeq":
            cond_sp = seq_ctn.find(".//p:stCondLst/p:cond[@evt='onClick']//p:spTgt", NS)
            if cond_sp is not None:
                trigger_spid = cond_sp.attrib.get("spid")

        child_list = seq_ctn.find("p:childTnLst", NS) if seq_ctn is not None else None
        if child_list is None:
            continue

        for click_par in child_list.findall("p:par", NS):
            is_new_click = True
            for inner_ctn in click_par.findall(".//p:cTn", NS):
                preset_id = inner_ctn.attrib.get("presetID")
                preset_sub = inner_ctn.attrib.get("presetSubtype")
                preset_cls = inner_ctn.attrib.get("presetClass", "entr")
                if not preset_id and preset_cls != "entr":
                    continue

                for sp_tgt in inner_ctn.findall(".//p:spTgt", NS):
                    spid = sp_tgt.attrib.get("spid")
                    if not spid:
                        continue
                    anim_spec = map_preset_to_animation(preset_id, preset_sub)

                    if trigger_spid:
                        triggers_by_spid.setdefault(trigger_spid, [])
                        if spid not in triggers_by_spid[trigger_spid]:
                            triggers_by_spid[trigger_spid].append(spid)
                        anim_by_spid[spid] = {
                            **anim_spec,
                            "initiallyHidden": True,
                        }
                    else:
                        if is_new_click:
                            main_order += 1
                            is_new_click = False
                        if spid not in anim_by_spid:
                            anim_by_spid[spid] = {
                                **anim_spec,
                                "order": main_order,
                            }

    return anim_by_spid, triggers_by_spid


def extract_shape_colors(shape: Any) -> Tuple[Optional[str], Optional[str]]:
    bg_hex = None
    fg_hex = None
    try:
        if hasattr(shape, "fill") and shape.fill.type is not None:
            fg = getattr(shape.fill, "fore_color", None)
            if fg and hasattr(fg, "rgb"):
                bg_hex = rgb_to_hex(fg.rgb)
    except Exception:
        pass

    try:
        if shape.has_text_frame:
            for p in shape.text_frame.paragraphs:
                for r in p.runs:
                    if r.font.color and hasattr(r.font.color, "rgb") and r.font.color.rgb:
                        fg_hex = rgb_to_hex(r.font.color.rgb)
                        break
                if fg_hex:
                    break
    except Exception:
        pass
    return bg_hex, fg_hex


def extract_font_size(shape: Any) -> Optional[int]:
    try:
        if shape.has_text_frame:
            for p in shape.text_frame.paragraphs:
                if p.font.size:
                    return int(round(p.font.size.pt))
                for r in p.runs:
                    if r.font.size:
                        return int(round(r.font.size.pt))
    except Exception:
        pass
    return None


def guess_stage_for_index(idx: int, total_slides: int, title_text: str) -> Tuple[str, int]:
    """Maps a slide cleanly onto one of the 15 sequential stages (Slide 3 removed)."""
    t = title_text.lower()
    keyword_map = [
        ("greeting", ["শুভেচ্ছা", "স্বাগতম", "welcome", "greeting"]),
        ("teacher_intro", ["শিক্ষক পরিচিতি", "পাঠ পরিচিতি", "teacher", "lesson intro"]),
        ("outcomes", ["শিখনফল", "learning outcome"]),
        ("warmup", ["আবেগ", "বাস্তব", "warmup"]),
        ("declaration", ["পাঠ ঘোষণা", "declaration"]),
        ("practice_question", ["মূল প্রশ্ন", "practice question"]),
        ("practice_task", ["হাতে-কলমে", "পাঠ্যবই", "practice task"]),
        ("individual_work", ["একক কাজ", "individual"]),
        ("pair_work", ["জোড়ায়", "জোড়ায়", "pair"]),
        ("group_work", ["দলীয় কাজ", "দলীয় কাজ", "group work"]),
        ("group_presentation", ["দলীয় উপস্থাপনা", "দলীয় উপস্থাপনা", "presentation"]),
        ("evaluation", ["মূল্যায়ন", "মূল্যায়ন", "evaluation"]),
        ("homework", ["বাড়ির কাজ", "বাড়ির কাজ", "homework"]),
        ("thank_you", ["ধন্যবাদ", "সমাপ্তি", "thank"]),
    ]
    for st, kws in keyword_map:
        if any(k in t for k in kws):
            step = next(i + 1 for i, item in enumerate(MANDATORY_STAGES_16) if item[0] == st)
            return st, step

    total_stages = len(MANDATORY_STAGES_16)
    if total_slides > total_stages and 7 <= idx <= 7 + (total_slides - total_stages):
        return "practice", 8
    if total_slides > total_stages and idx > 7 + (total_slides - total_stages):
        mapped_idx = min(total_stages - 1, idx - (total_slides - total_stages))
        return MANDATORY_STAGES_16[mapped_idx][0], mapped_idx + 1

    clamped = min(total_stages - 1, idx)
    return MANDATORY_STAGES_16[clamped][0], clamped + 1


def convert_pptx_to_json(
    pptx_path: Path,
    assets_dir: Optional[Path] = None,
    public_prefix: str = "/uploads/pptx",
    class_name: str = "প্রথম",
    subject_name: str = "আমার বাংলা বই",
    chapter_name: str = DEFAULT_SLIDE2_CHAPTER,
    period_label: str = "পিরিয়ড ১",
    scaffold_16: bool = True,
) -> Dict[str, Any]:
    prs = Presentation(str(pptx_path))
    slide_w = float(prs.slide_width or 9144000)
    slide_h = float(prs.slide_height or 5143500)

    if assets_dir:
        assets_dir.mkdir(parents=True, exist_ok=True)

    parsed_slides: List[Dict[str, Any]] = []
    total_raw = len(prs.slides)

    for s_idx, slide in enumerate(prs.slides):
        xml_root = ET.fromstring(ET.tostring(slide._element))
        anim_by_spid, triggers_by_spid = parse_slide_timing_xml(xml_root)

        elements: List[Dict[str, Any]] = []
        spid_to_el_id: Dict[str, str] = {}
        raw_texts: List[str] = []

        for sh_idx, shape in enumerate(slide.shapes):
            spid = str(getattr(shape, "shape_id", sh_idx + 1))
            el_id = f"s{s_idx + 1}_el{sh_idx + 1}"
            spid_to_el_id[spid] = el_id

            x_pct = clamp((float(shape.left) / slide_w) * 100.0, 0.0, 95.0)
            y_pct = clamp((float(shape.top) / slide_h) * 100.0, 0.0, 95.0)
            w_pct = clamp((float(shape.width) / slide_w) * 100.0, 5.0, 100.0)
            h_pct = clamp((float(shape.height) / slide_h) * 100.0, 5.0, 100.0)

            # Image extraction
            if shape.shape_type == MSO_SHAPE_TYPE.PICTURE and hasattr(shape, "image"):
                ext = shape.image.ext or "png"
                img_filename = f"slide_{s_idx + 1}_img_{sh_idx + 1}.{ext}"
                image_url = f"{public_prefix.rstrip('/')}/{img_filename}"
                if assets_dir:
                    (assets_dir / img_filename).write_bytes(shape.image.blob)

                anim_raw = anim_by_spid.get(spid, {"type": "zoom", "duration": 0.42})
                el_obj: Dict[str, Any] = {
                    "id": el_id,
                    "type": "image",
                    "shapeVariant": "rounded_box",
                    "imageUrl": image_url,
                    "x": x_pct,
                    "y": y_pct,
                    "w": w_pct,
                    "h": h_pct,
                    "bgColor": "#FFFFFF",
                    "borderColor": "#CBD5E1",
                    "animation": {
                        "type": anim_raw.get("type", "zoom"),
                        **({"direction": anim_raw["direction"]} if "direction" in anim_raw else {}),
                        **({"order": anim_raw["order"]} if "order" in anim_raw else {}),
                        "duration": anim_raw.get("duration", 0.42),
                    },
                }
                if anim_raw.get("initiallyHidden"):
                    el_obj["initiallyHidden"] = True
                elements.append(el_obj)
                continue

            # Textbox / AutoShape
            text_content = ""
            if shape.has_text_frame:
                text_content = "\n".join(
                    p.text.strip() for p in shape.text_frame.paragraphs if p.text.strip()
                ).strip()

            if not text_content and shape.shape_type != MSO_SHAPE_TYPE.AUTO_SHAPE:
                continue

            if text_content:
                raw_texts.append(text_content)

            bg_hex, fg_hex = extract_shape_colors(shape)
            font_sz = extract_font_size(shape) or 22
            anim_raw = anim_by_spid.get(spid, {"type": "fade", "duration": 0.4})
            is_trigger_source = spid in triggers_by_spid

            el_type = "button" if is_trigger_source else (
                "shape" if shape.shape_type == MSO_SHAPE_TYPE.AUTO_SHAPE else "card"
            )
            el_obj = {
                "id": el_id,
                "type": el_type,
                "shapeVariant": "pill" if is_trigger_source else "rounded_box",
                "content": text_content or "শেপ",
                "x": x_pct,
                "y": y_pct,
                "w": w_pct,
                "h": h_pct,
                "bgColor": bg_hex or ("#FEF3C7" if is_trigger_source else "#FFFFFF"),
                "textColor": fg_hex or "#0F172A",
                "borderColor": "#F59E0B" if is_trigger_source else "#CBD5E1",
                "fontSize": max(14, min(60, font_sz)),
                "textAlign": "center",
                "animation": {
                    "type": anim_raw.get("type", "fade"),
                    **({"direction": anim_raw["direction"]} if "direction" in anim_raw else {}),
                    **({"order": anim_raw["order"]} if "order" in anim_raw else {}),
                    "duration": anim_raw.get("duration", 0.42),
                },
                "speechText": text_content or None,
            }
            if anim_raw.get("initiallyHidden"):
                el_obj["initiallyHidden"] = True
            if not el_obj["speechText"]:
                el_obj.pop("speechText")

            elements.append(el_obj)

        # Second pass on elements: resolve trigger spids -> generated el_ids
        for sh_idx, shape in enumerate(slide.shapes):
            spid = str(getattr(shape, "shape_id", sh_idx + 1))
            if spid not in triggers_by_spid:
                continue
            src_id = spid_to_el_id.get(spid)
            target_ids = [
                spid_to_el_id[t]
                for t in triggers_by_spid[spid]
                if t in spid_to_el_id
            ]
            if not src_id or not target_ids:
                continue
            for el in elements:
                if el["id"] == src_id:
                    el["trigger"] = {
                        "triggerId": f"trig_{src_id}",
                        "targetElementIds": target_ids,
                        "action": "toggle",
                        "hint": "চাপ দিন",
                    }
                    break

        slide_title = raw_texts[0].splitlines()[0][:80] if raw_texts else f"স্লাইড {s_idx + 1}"
        stage, step_num = guess_stage_for_index(s_idx, total_raw, slide_title)
        stage_meta = next(
            (m for m in MANDATORY_STAGES_16 if m[0] == stage), MANDATORY_STAGES_16[7]
        )

        slide_dict: Dict[str, Any] = {
            "slideNumber": s_idx + 1,
            "stepNumber": step_num,
            "stage": stage,
            "stageLabel": stage_meta[1],
            "emoji": stage_meta[2],
            "stageIcon": STAGE_ICON_DEFAULTS.get(stage),
            "transition": "slide" if stage != "greeting" else "fade",
            "title": slide_title,
            "speechText": " ".join(raw_texts)[:350] or slide_title,
            "background": {
                "mode": "auto",
                "src": "/allicon/slide_background.png",
                "fit": "cover",
                "overlayOpacity": 0,
            },
            "media": {"images": [], "video": None},
        }
        if elements and stage != "teacher_intro":
            slide_dict["elements"] = elements
        if stage == "teacher_intro":
            slide_dict["title"] = "শিক্ষক ও পাঠ পরিচিতি"
            slide_dict["subtitle"] = DEFAULT_SLIDE2_SUBTITLE
            slide_dict["teacherPhotoUrl"] = "/allicon/my-picture.png"
            slide_dict["teacherName"] = DEFAULT_TEACHER_NAME
            slide_dict["teacherTitle"] = DEFAULT_TEACHER_TITLE
            slide_dict["schoolName"] = DEFAULT_TEACHER_SCHOOL
            slide_dict["teacherBadge"] = DEFAULT_TEACHER_BADGE
            slide_dict["teacherDistrict"] = DEFAULT_TEACHER_DISTRICT
            slide_dict["teacherPhone"] = DEFAULT_TEACHER_WHATSAPP
            slide_dict["teacherBio"] = DEFAULT_TEACHER_BIO
            slide_dict["chapterName"] = chapter_name or DEFAULT_SLIDE2_CHAPTER
            slide_dict["className"] = class_name
            slide_dict["subjectName"] = subject_name
            slide_dict["periodLabel"] = period_label

        parsed_slides.append(slide_dict)

    # Optionally ensure all 15 sequential stages exist in exact order
    if scaffold_16:
        by_stage: Dict[str, List[Dict[str, Any]]] = {}
        for ps in parsed_slides:
            by_stage.setdefault(ps["stage"], []).append(ps)

        final_slides: List[Dict[str, Any]] = []
        for idx, (st, st_label, emoji, def_title) in enumerate(MANDATORY_STAGES_16):
            matched = by_stage.get(st)
            if matched:
                final_slides.extend(matched)
            else:
                blank: Dict[str, Any] = {
                    "slideNumber": idx + 1,
                    "stepNumber": idx + 1,
                    "stage": st,
                    "stageLabel": st_label,
                    "emoji": emoji,
                    "stageIcon": STAGE_ICON_DEFAULTS.get(st),
                    "transition": "fade",
                    "title": def_title,
                    "body": "",
                    "speechText": def_title,
                    "background": {
                        "mode": "auto",
                        "src": "/allicon/slide_background.png",
                        "fit": "cover",
                        "overlayOpacity": 0,
                    },
                    "media": {"images": [], "video": None},
                }
                if st == "teacher_intro":
                    blank["subtitle"] = DEFAULT_SLIDE2_SUBTITLE
                    blank["teacherPhotoUrl"] = "/allicon/my-picture.png"
                    blank["teacherName"] = DEFAULT_TEACHER_NAME
                    blank["teacherTitle"] = DEFAULT_TEACHER_TITLE
                    blank["schoolName"] = DEFAULT_TEACHER_SCHOOL
                    blank["teacherBadge"] = DEFAULT_TEACHER_BADGE
                    blank["teacherDistrict"] = DEFAULT_TEACHER_DISTRICT
                    blank["teacherPhone"] = DEFAULT_TEACHER_WHATSAPP
                    blank["teacherBio"] = DEFAULT_TEACHER_BIO
                    blank["chapterName"] = chapter_name or DEFAULT_SLIDE2_CHAPTER
                    blank["className"] = class_name
                    blank["subjectName"] = subject_name
                    blank["periodLabel"] = period_label
                final_slides.append(blank)
    else:
        final_slides = parsed_slides

    for idx, sl in enumerate(final_slides):
        sl["slideNumber"] = idx + 1

    return {
        "version": 2,
        "title": f"{chapter_name} — {period_label}",
        "className": class_name,
        "subjectName": subject_name,
        "chapterName": chapter_name,
        "periodLabel": period_label,
        "periodTitle": DEFAULT_SLIDE2_SUBTITLE,
        "presentationSettings": {
            "aspectRatio": "16:9",
            "width": 1280,
            "height": 720,
            "fullscreenEnabled": True,
        },
        "slides": final_slides,
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Convert a .pptx presentation into Teacher's Diary animated JSON."
    )
    parser.add_argument("pptx_file", type=Path, help="Input .pptx file path")
    parser.add_argument(
        "-o", "--output", type=Path, default=Path("slides_output.json"), help="Output JSON path"
    )
    parser.add_argument(
        "--assets-dir",
        type=Path,
        default=None,
        help="Directory to extract embedded images (e.g. public/uploads/pptx/lesson)",
    )
    parser.add_argument(
        "--public-prefix",
        default="/uploads/pptx",
        help="Web URL prefix for extracted images",
    )
    parser.add_argument("--class-name", default="প্রথম", help="Class name (Bangla)")
    parser.add_argument("--subject-name", default="আমার বাংলা বই", help="Subject name")
    parser.add_argument("--chapter-name", default=DEFAULT_SLIDE2_CHAPTER, help="Chapter name")
    parser.add_argument("--period-label", default="পিরিয়ড ১", help="Period label")
    parser.add_argument(
        "--no-scaffold-16",
        action="store_true",
        help="Do not auto-fill missing mandatory 16 stages",
    )

    args = parser.parse_args()
    if not args.pptx_file.exists():
        print(f"Error: Input file not found: {args.pptx_file}", file=sys.stderr)
        sys.exit(1)

    deck = convert_pptx_to_json(
        pptx_path=args.pptx_file,
        assets_dir=args.assets_dir,
        public_prefix=args.public_prefix,
        class_name=args.class_name,
        subject_name=args.subject_name,
        chapter_name=args.chapter_name,
        period_label=args.period_label,
        scaffold_16=not args.no_scaffold_16,
    )

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(deck, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Converted {len(deck['slides'])} slides -> {args.output}")


if __name__ == "__main__":
    main()
