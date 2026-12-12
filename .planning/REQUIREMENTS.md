# Requirements: v1.8 변경 이력 종목별 추이 개선

**Core Value:** 투자자가 ETF 실질 부담 비용을 한눈에 비교할 수 있어야 한다.

## v1 Requirements

### 종목 목록 (LIST)
- [x] **LIST-01**: 사용자는 `/changelog/`에서 메인 화면처럼 종목 목록(종목명·코드·현재 총보수·기타비용)을 본다.
- [x] **LIST-02**: 사용자는 종목 이름·코드로 검색하고 카테고리로 목록을 좁힐 수 있다.
- [x] **LIST-03**: 사용자는 기존 날짜별 변경 목록을 같은 페이지 보조 영역에서 계속 볼 수 있다.

### 추세 (TRND)
- [x] **TRND-01**: 사용자는 종목 행에서 총보수·기타비용 추세 배지(▲증가 ▼감소 ─유지)와 총 변화량(예: 0.05%→0.03%)을 본다.
- [x] **TRND-02**: 사용자는 "증가만/감소만/전체" 추세 필터를 쓸 수 있다.
- [x] **TRND-03**: 사용자는 변화 폭이 큰 순으로 정렬할 수 있다.
- [x] **TRND-04**: 변동 이력이 없는 종목은 "변동 없음"으로, 데이터가 없는 종목은 "-"로 표시되고 가짜 추세를 만들지 않는다.

### 그래프 (CHRT)
- [x] **CHRT-01**: 사용자가 종목을 누르면 해당 행 아래로 총보수·기타비용 변동 그래프(기존 fee-history 차트 재사용)가 펼쳐지고, 다시 누르면 닫힌다.
- [x] **CHRT-02**: 사용자는 펼친 영역에서 총보수/기타비용을 전환하고 변동 내역(날짜·값·증감)을 본다.
- [x] **CHRT-03**: 한 번에 하나의 종목만 펼쳐지고, URL 해시(`#code`)로 특정 종목이 펼쳐진 상태를 공유할 수 있다.

### 품질 (QUAL)
- [x] **QUAL-01**: 신규 문구가 8개 언어(ko, en, vi, zh, ja, th, tl, km)로 제공된다.
- [x] **QUAL-02**: 키보드 조작·aria-expanded·320px 모바일에서 동작하고 pytest·node 테스트가 통과한다.

## Future Requirements
- 구글 Drive 저장·로그인 (시드 후보)
- 부채 정리 항목 (PROJECT.md Next Milestone Goals)

## Out of Scope
- 새 데이터 수집·fee-history.json 스키마 변경 — 기존 데이터로 충분
- 종목 간 겹침 비교 — `/compare/`가 담당

## Traceability
| Requirement | Phase |
|-------------|-------|
| LIST-01, LIST-02, TRND-01, TRND-04 | Phase 29 |
| CHRT-01, CHRT-02, CHRT-03 | Phase 30 |
| TRND-02, TRND-03, LIST-03 | Phase 31 |
| QUAL-01, QUAL-02 | Phase 31 |
