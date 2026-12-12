"""Parity test: changelog list i18n keys exist in all 8 language packs (Phase 29 LIST-01/02, TRND-01/04)."""
import json
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
LANGS = ["ko", "en", "vi", "zh", "ja", "th", "tl", "km"]

NEW_KEYS = [
    "changelog_search_label",
    "changelog_search_placeholder",
    "changelog_col_fee_trend",
    "changelog_col_other_trend",
    "changelog_trend_up",
    "changelog_trend_down",
    "changelog_trend_flat",
    "changelog_trend_none",
    "changelog_count",
    "changelog_list_empty",
]

KO_EXPECTED = dict(zip(NEW_KEYS, [
    "종목명 또는 코드 검색",
    "종목명·코드 검색",
    "총보수 추세",
    "기타비용 추세",
    "증가",
    "감소",
    "변동 없음",
    "데이터 없음",
    "{n}개 종목",
    "조건에 맞는 종목이 없습니다. 검색어나 카테고리를 바꿔 보세요.",
]))

EN_EXPECTED = dict(zip(NEW_KEYS, [
    "Search by name or code",
    "Search name or code",
    "Total fee trend",
    "Other cost trend",
    "Increased",
    "Decreased",
    "No change",
    "No data",
    "{n} ETFs",
    "No ETFs match. Try a different search or category.",
]))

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
        assert ko.get(key) == expected, f"ko: {key} differs from UI-SPEC"


def test_en_copy_exact():
    en = _load("en")
    for key, expected in EN_EXPECTED.items():
        assert en.get(key) == expected, f"en: {key} differs from UI-SPEC"
