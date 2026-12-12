# Phase 29: 종목 목록과 추세 배지 - Context

**Gathered:** 2026-12-12
**Status:** Ready for planning
**Mode:** Auto (user stated intent in /gsd-new-milestone; remaining choices at Claude's discretion)

<domain>
## Phase Boundary

`/changelog/`를 날짜별 변경 나열이 아닌 메인 화면 스타일의 종목 목록으로 바꾸고, 종목별 총보수·기타비용 추세 배지(▲▼─)와 총 변화량을 보여 준다. 검색·카테고리 필터 포함. 그래프 펼침(Phase 30), 추세 필터·정렬·날짜별 목록 보존·8개 언어 마감(Phase 31)은 범위 밖.
</domain>

<decisions>
## Implementation Decisions

- 사용자 의도: "종목을 메인 화면처럼 나열 → 종목 클릭 → 하단에 보수 변경 그래프 → 늘어나는지 줄어드는지 파악". 날짜별 나열은 무엇이 무엇인지 알 수 없어 불만.
- 데이터는 기존 `fee-history.json`(names + 종목별 변동 시점)과 `data.json`을 쓴다. 스키마 변경·새 수집 없음.
- 추세 판정은 이력의 첫 값과 마지막(현재) 값 비교. 결측(null)은 건너뛰고 가짜 변동을 만들지 않는다(v1.4 DATA-07~10 원칙).
- 이력 없음 → "변동 없음", 데이터 없음 → "-".
- 허용 오차(2026-12-12 결정): |현재값 − 첫 값| < 0.005%p이면 "유지(변동 없음)"로 본다. 초기 이력이 소수 둘째 자리로 저장돼 생긴 반올림 차이(예: 기타비용 0.06 → 0.0613, 59개 중 24개)가 ▲/▼로 보이지 않게 하기 위함. 0.005%p 이상은 실제 변동으로 판정한다(0.06 → 0.07은 증가).
- 순수 JS 추세 계산 함수는 node 테스트 가능하게 분리한다(기존 compare-calc.js 패턴 참고).
- 목록 UI는 메인 테이블 스타일·검색·카테고리 필터를 재사용한다. 기존 날짜별 목록은 이 단계에서 제거하지 말고 Phase 31에서 보조 영역으로 이동할 수 있게 남긴다.

### Claude's Discretion
레이아웃 세부, 배지 색상·아이콘(색 외 텍스트/기호로도 구분: a11y), 파일 분리 방식, 신규 문구 키 이름. 신규 문구는 ko/en 우선 작성하되 8개 언어 키 누락이 없도록 translations.js에 모두 추가하는 것을 권장(검수는 Phase 31).
</decisions>

<code_context>
## Existing Code Insights

- `script.js`: `CHANGELOG_URL`, `FEE_HISTORY_URL`, `renderFeeHistoryChart`(L1616), `computeFeeChartScale`, 변경이력 렌더 `#changelogList`(L1200~), 메인 테이블 `#tableBody`.
- `changelog/index.html`: `data-page="changelog"`, `#changelogList`, `#changelogStatus`.
- 테스트: pytest 483 + node 15.
</code_context>

<specifics>
- 사용자 요청 원문 취지: 메인 화면처럼 종목 나열, 클릭 시 하단 그래프.
</specifics>

<deferred>
- 추세 필터·정렬, 날짜별 목록 보조 영역, 8개 언어 검수 → Phase 31
- 그래프 펼침 → Phase 30
</deferred>
