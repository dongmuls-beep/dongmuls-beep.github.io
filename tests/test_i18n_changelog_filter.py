"""Parity/audit test: changelog filter/sort/by-date i18n keys in all 8 packs (Phase 31 QUAL-01)."""
import json
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
LANGS = ["ko", "en", "vi", "zh", "ja", "th", "tl", "km"]

NEW_KEYS = [
    "changelog_filter_label", "changelog_filter_all", "changelog_filter_up", "changelog_filter_down",
    "changelog_basis_label", "changelog_basis_fee", "changelog_basis_other",
    "changelog_sort_label", "changelog_sort_code", "changelog_sort_change", "changelog_by_date_title",
]

KO_EXPECTED = dict(zip(NEW_KEYS, [
    "추세 필터", "전체", "증가만", "감소만", "비교 기준", "총보수", "기타비용",
    "정렬", "기본 순서", "변화 큰 순", "날짜별 변경 내역",
]))

EN_EXPECTED = dict(zip(NEW_KEYS, [
    "Trend filter", "All", "Increased only", "Decreased only", "Compare by", "Total fee", "Other costs",
    "Sort", "Default order", "Largest change", "Changes by date",
]))

PRIOR_KEYS = [
    "changelog_search_label", "changelog_search_placeholder", "changelog_col_fee_trend",
    "changelog_col_other_trend", "changelog_list_empty", "changelog_expand_hint",
    "changelog_detail_label", "changelog_field_switch_label",
]

HANGUL_RE = re.compile("[가-힣ㄱ-ㆎ]")


def _load(lang):
    with open(ROOT / "i18n" / f"{lang}.json", encoding="utf-8-sig") as f:
        return json.load(f)


@pytest.mark.parametrize("lang", LANGS)
def test_keys_present_and_plain(lang):
    pack = _load(lang)
    for key in NEW_KEYS:
        assert key in pack, f"{lang}: missing {key}"
        value = pack[key]
        assert isinstance(value, str) and value.strip(), f"{lang}: empty {key}"
        assert "<" not in value, f"{lang}: {key} contains HTML"


def test_ko_copy_exact():
    ko = _load("ko")
    for key, expected in KO_EXPECTED.items():
        assert ko.get(key) == expected, f"ko: {key} differs from plan copy"


def test_en_copy_exact():
    en = _load("en")
    for key, expected in EN_EXPECTED.items():
        assert en.get(key) == expected, f"en: {key} differs from plan copy"


@pytest.mark.parametrize("lang", [l for l in LANGS if l != "ko"])
def test_no_hangul_in_changelog_copy(lang):
    for key, value in _load(lang).items():
        if key.startswith("changelog_") and isinstance(value, str):
            assert not HANGUL_RE.search(value), f"{lang}: Hangul left in {key}"


@pytest.mark.parametrize("lang", ["vi", "zh", "ja", "th", "km"])
def test_no_copy_left_in_english(lang):
    pack, en = _load(lang), _load("en")
    for key in NEW_KEYS + PRIOR_KEYS:
        if key in en:
            assert pack[key] != en[key], f"{lang}: {key} still English"
