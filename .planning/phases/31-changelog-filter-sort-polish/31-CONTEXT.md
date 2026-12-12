# Phase 31: 필터·정렬·날짜별 목록·다국어·검증 - Context

**Gathered:** 2026-12-13
**Status:** Ready for planning
**Mode:** Auto (user chose scope in /gsd-new-milestone: 추세 필터·정렬, 검색·카테고리, 기존 날짜별 목록 유지)

<domain>
## Phase Boundary

Phase 29-30의 `/changelog/` 종목 표에 (1) 추세 필터(전체/증가만/감소만), (2) 변화 큰 순 정렬, (3) 숨겨둔 날짜별 변경 목록(`#changelogByDate`)을 보조 영역으로 노출, (4) 8개 언어 문구 점검, (5) 키보드·a11y·320px·테스트 마감을 한다. 새 데이터/스키마 없음.
</domain>

<decisions>
## Implementation Decisions

- 추세 필터: 기존 `ChangelogTrend.matchesFilter` 재사용 가능 여부 확인 후 확장. 필터는 "총보수 기준"과 "기타비용 기준" 중 선택 가능해야 한다면 단순화: 필터 하나(전체/증가/감소) + 대상 필드 토글(총보수/기타비용, 기본 총보수). 가짜 추세(±0.005%p 허용오차, Phase 29 결정)는 그대로 flat 처리.
- 정렬: 기본(종목코드 순) / 변화 큰 순(절대 변화량 내림차순, 선택 필드 기준). 변동 없음·데이터 없음은 뒤로.
- 필터·정렬은 검색·카테고리 탭과 함께 AND로 동작한다. 결과 건수를 role=status로 알린다. 펼친 행이 걸러지면 닫는다(Phase 30 동작 유지).
- 날짜별 변경 목록은 `<details>` 접이식 "날짜별 변경 내역" 섹션으로 표 아래에 노출(기본 접힘). 접힘 상태에서는 렌더/가져오기 비용을 줄이기 위해 펼칠 때 렌더해도 된다(기존 renderChangelog 재사용, 그 retry 버튼 도달 가능해야 함).
- Phase 29 리뷰 WR-02(숨겨진 목록의 낭비 fetch)는 이 단계에서 해소한다.
- 신규 문구는 i18n 8개 언어 + parity pytest. 6개 언어(vi/zh/ja/th/tl/km) 문구는 기계번역 수준임을 SUMMARY에 명시(원어민 검수는 부채로 남김).
- QUAL-02: 키보드 조작(탭 포커스 순서, Enter/Space), aria-expanded/pressed, 320px에서 가로 스크롤 없이 깨지지 않는 컨트롤, pytest+node 전부 통과. Selenium 헤드리스로 확인 가능(오케스트레이터가 별도 수행).

### Claude's Discretion
컨트롤 배치(검색·탭 아래 한 줄), 라벨 문구, 파일 분리.
</decisions>

<code_context>
- changelog-trend.js(computeTrend, matchesFilter), script.js renderChangelogList/renderChangelogTabs/detail row(Phase 30), i18n/*.json, tests/changelog_list_check.js, tests/a11y_states_check.js.
</code_context>

<deferred>
- 6개 언어 원어민 검수, hashchange 처리
</deferred>
