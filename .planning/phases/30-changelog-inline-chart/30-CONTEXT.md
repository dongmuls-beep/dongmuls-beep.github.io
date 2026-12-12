# Phase 30: 행 아래 변동 그래프 펼침 - Context

**Gathered:** 2026-12-12
**Status:** Ready for planning
**Mode:** Auto (user intent stated in /gsd-new-milestone; rest at Claude's discretion)

<domain>
## Phase Boundary

Phase 29의 `/changelog/` 종목 표에서 행을 누르면 그 행 바로 아래에 총보수·기타비용 변동 그래프와 변동 내역이 인라인으로 펼쳐진다. 추세 필터·정렬·날짜별 목록(Phase 31)은 범위 밖.
</domain>

<decisions>
## Implementation Decisions

- 사용자 의도: "종목을 누르면 하단으로 보수 변경 그래프가 열리면서 점점 늘어나는지 줄어드는지 파악".
- 기존 메인 화면 fee-history 모달의 차트·내역 렌더(`renderFeeHistoryChart`, `renderFeeHistoryList`, `renderFeeHistoryContent`, `loadFeeHistory`)를 재사용한다. 모달 로직을 복제하지 말고 컨테이너 독립 함수로 공유한다(모달 동작 회귀 금지, fee_chart_check.js 유지).
- 행은 키보드 접근 가능해야 한다: 행 안에 토글 버튼(종목명 버튼, `aria-expanded`, `aria-controls`)을 두고, 펼침 영역은 바로 아래 `tr`(colspan 4)에 렌더한다. Phase 29 UI-SPEC의 "행은 inert"는 이 단계에서 이 방식으로 대체한다.
- 한 번에 하나만 펼친다. 같은 행 재클릭 시 닫힌다. 다른 행 클릭 시 이전 것을 닫는다.
- 펼침 영역에 총보수/기타비용 전환(탭 또는 두 차트 연속 표시 중 택1)과 변동 내역(날짜·값·증감)을 보인다. 기본 필드는 행에서 누른 추세 셀의 필드가 없으면 총보수.
- URL 해시 `#<code>`로 펼친 종목을 공유한다. 로드 시 해시가 있으면 해당 행을 펼치고 스크롤한다. 펼침/닫힘 시 해시를 `history.replaceState`로 갱신한다. 알 수 없는 코드는 무시.
- 검색·카테고리로 행이 사라지면 펼침도 닫는다(또는 유지하지 않음).
- 추세 방향이 차트 제목 영역에 한 줄로 요약된다(예: "총보수 0.05% → 0.03% ▼감소"). Phase 29의 ChangelogTrend 재사용.
- 신규 문구는 i18n/*.json 8개 언어 모두 추가(기존 parity pytest 패턴).

### Claude's Discretion
펼침 애니메이션 없이 즉시 표시(prefers-reduced-motion 안전), 구체 마크업, 키 이름, 포커스 관리(펼친 뒤 포커스는 토글 버튼 유지).
</decisions>

<code_context>
- script.js: renderFeeHistoryModal/Content/Chart/List (~L1700-1900), Phase 29 renderChangelogList, `changelog-trend.js`.
- 테스트: tests/fee_chart_check.js, changelog_list_check.js, a11y_states_check.js, pytest i18n parity.
</code_context>

<deferred>
- 추세 필터·정렬, 날짜별 목록 → Phase 31
</deferred>
