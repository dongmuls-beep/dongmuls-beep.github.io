"""Parity test: changelog inline chart i18n keys exist in all 8 language packs (Phase 30 CHRT-01/02)."""
import json
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
LANGS = ["ko", "en", "vi", "zh", "ja", "th", "tl", "km"]

NEW_KEYS = ["changelog_expand_hint", "changelog_detail_label", "changelog_field_switch_label"]

KO_EXPECTED = dict(zip(NEW_KEYS, ["종목명이나 추세를 누르면 아래에 변동 그래프가 펼쳐집니다.", "{name} 비용 변동", "그래프 항목"]))

EN_EXPECTED = dict(zip(NEW_KEYS, ["Tap a name or trend to open its fee chart below.", "{name} fee changes", "Chart field"]))

PLACEHOLDER_RE = re.compile(r"\{[a-z]+\}")


def _load(lang):
    path = ROOT / "i18n" / f"{lang}.json"
    with open(path, encoding="utf-8-sig") as f:
        return json.load(f)


@pytest.mark.parametrize("lang", LANGS)
def test_keys_present_and_plain(lang):
    pack = _load(lang)
    for key in NEW_KEYS:
        assert key in pack, f"{lang}: missing {key}"
        value = pack[key]
        assert isinstance(value, str) and value.strip(), f"{lang}: empty {key}"
        assert "<" not in value, f"{lang}: {key} contains HTML"


@pytest.mark.parametrize("lang", LANGS)
def test_placeholders_match_ko(lang):
    pack = _load(lang)
    ko = _load("ko")
    for key in NEW_KEYS:
        assert key in pack, f"{lang}: missing {key}"
        assert set(PLACEHOLDER_RE.findall(pack[key])) == set(
            PLACEHOLDER_RE.findall(ko[key])
        ), f"{lang}: placeholder mismatch in {key}"


def test_ko_copy_exact():
    ko = _load("ko")
    for key, expected in KO_EXPECTED.items():
        assert ko.get(key) == expected, f"ko: {key} differs from plan copy"


def test_en_copy_exact():
    en = _load("en")
    for key, expected in EN_EXPECTED.items():
        assert en.get(key) == expected, f"en: {key} differs from plan copy"
