# ETF 실부담비용 비교 사이트 (etfsave.life)

## What This Is

한국 투자자를 위한 ETF 실부담비용 자동 비교 웹사이트. KOFIA(금융투자협회)에서 매일 자동으로 수수료 데이터를 수집하여 총보수·기타비용·매매중개수수료를 합산한 실부담비용 기준으로 ETF를 비교해준다. GitHub Pages에 정적 사이트로 배포되고, 데이터 수집은 집 서버가 매일 실행한다.

## Current State

v1.6(ETF 평가금액 추이 대시보드)와 v1.7(홈 서버 이전)이 shipped (2026-11-21). `/portfolio/`에서 보유 ETF의 일별 평가금액 추이를 브라우저 로컬 저장으로 확인한다(59개 종목 종가는 `prices/`). 일일 ETL(09:00 KST)과 시세 수집(14:30 KST)은 집 서버의 systemd timer가 실행하고 deploy key로 `main`에 push하며, GitHub Actions 일일 워크플로는 비활성이다. 사이트 서빙은 GitHub Pages 유지. 테스트: pytest 483 + node 15. 남은 부채: milestones/v1.6-MILESTONE-AUDIT.md, STATE.md Deferred Items.

## Next Milestone Goals

- 구글 Drive 저장·로그인 (시드 후보)
- 부채 정리: 24-HUMAN-CHECK 브라우저 확인, 6개 언어 고지 문구 검수, NAV-01 noindex 수용 확인, 재배포 약관 확인, 비활성 워크플로 중복·서버 잔존 디렉터리 정리, ufw 80/443, 미해결 UI 리뷰 항목

## Current Milestone: v1.8 변경 이력 종목별 추이 개선

**Goal:** `/changelog/`를 날짜별 변경 나열 대신 메인 화면처럼 종목 목록으로 보여 주고, 종목을 누르면 아래로 총보수·기타비용 변동 그래프가 펼쳐져 ETF 보수가 늘고 있는지 줄고 있는지 한눈에 파악하게 한다.

**Target features:**
- 종목 목록 중심 `/changelog/` (메인 화면 스타일, 종목 선택 시 하단에 변동 그래프 펼침, 기존 fee-history 차트 재사용)
- 추세 배지(▲증가 ▼감소 ─유지)와 총 변화량(예: 0.05%→0.03%)
- 추세 필터(증가만/감소만)·변화 큰 순 정렬
- 종목 검색·카테고리 필터
- 기존 날짜별 변경 목록 보존(보조 영역)

## Core Value

투자자가 ETF 선택 시 숨겨진 비용까지 포함한 실질 부담 비용을 한눈에 비교할 수 있어야 한다.

## Requirements

### Validated

- ✓ 홈 서버 ETL·시세 수집·systemd timer·서버 push·Tailscale ssh·운영 문서 (SRV-01~05, OPS-01~03) — v1.7
- ✓ 공공데이터 시세 스파이크·가격 수집 파이프라인·평가금액 계산·로컬 저장·`/portfolio/` UI 8개 언어·고지·백업 유도·내비 링크 (SPIKE-01~05, PRICE-01~05, CALC-06, STORE-01~02, PF-01~03, I18N-01, A11Y-11, SAFE-01~02, NAV-01, VERIFY-01) — v1.6
- ✓ RSS 실패 시 CI 실패·피드 중복 제거·정확한 수치·결정성 (DATA-11~12, CI-01, FEED-05~08) — v1.5
- ✓ /compare/ 리사이즈·th·언어 이벤트·320px·a11y 정리, footer gap, 문서 보정 (CMP-07~11, A11Y-10, POLISH-01~02) — v1.5
- ✓ 결측 수수료 null 처리, 가짜 변동 차단, 프런트 "-"·정렬·배지 (DATA-07~10) — v1.4
- ✓ 총보수·기타비용 변동 RSS 2.0 피드 + 구독 링크 (FEED-01~04) — v1.4
- ✓ 모바일 접근성 Critical/Major + 8개 언어 ARIA (A11Y-01~09) — v1.4
- ✓ ETF 2~4개 직접 비교 페이지·겹침 차트 (CMP-01~06) — v1.4
- ✓ 누적 비용 계산기, 전 종목 순위표, URL 공유, 면책 8개 언어 (CALC-01~05) — v1.4
- ✓ 수수료 변동 시점만 기록하는 fee-history.json 일일 누적 (HIST-01~04) — v1.3
- ✓ data.json git 히스토리 backfill (BACK-01~03) — v1.3
- ✓ 수수료 셀 클릭 시 변동 추이 차트·내역 모달, 8개 언어 (CHART-01~06) — v1.3
- ✓ 영숫자 KRX 코드 ETF AUM·거래량 매칭 (DATA-04) — v1.2
- ✓ 변경 이력 가짜 변동 제거 + 대량 보정 재발 방지 (DATA-05, DATA-06) — v1.2
- ✓ 데이터 유효성 검사 레이어 (수수료 범위·중복 코드·이상치 soft-warning) — v1.1
- ✓ XSS 개선 (escapeHtml 일관 적용, innerHTML 감사) — v1.1
- ✓ ETL 단위 테스트 (헤더 감지, 수수료 계산, 데이터 매칭) + CI 게이트 — v1.1
- ✓ 모바일 헤더 숨김 글리치 / 빈 변경 이력 테이블 수정 — v1.1
- ✓ ETL 설정 환경 변수화 (GAS URL 하드코딩 제거) — Validated in Phase 1: ETL 안정성 강화
- ✓ ETL 안정성 강화 (Selenium 재시도 로직, 에러 처리 개선) — Validated in Phase 1: ETL 안정성 강화
- ✓ KOFIA에서 ETF 수수료 Excel 파일 매일 자동 다운로드 (Selenium + GitHub Actions) — existing
- ✓ 실부담비용 자동 계산 (총보수 + 기타비용 + 매매중개수수료) — existing
- ✓ data.json으로 정적 파일 출력 및 GitHub Pages 자동 배포 — existing
- ✓ ETF 카테고리별 필터링 및 비교 테이블 렌더링 — existing
- ✓ 8개 언어 다국어 지원 (ko, en, vi, zh, ja, th, tl, km) — existing
- ✓ ISA·연금저축·IRP 계좌 가이드 페이지 — existing
- ✓ ETF 수수료 변경 이력(changelog) 페이지 — existing
- ✓ Google Sheets를 통한 관리 종목 목록 관리 — existing
- ✓ 반응형 디자인 (모바일/데스크톱), 글래스모피즘 테마 — existing
- ✓ SEO 최적화 (sitemap, robots.txt, 구조화 데이터) — existing

### Active

- [ ] 변경 이력 종목별 추이 개선 (TRND-01~, 상세: REQUIREMENTS.md) — v1.8

### Out of Scope

- 사용자 로그인/계정 — 공개 서비스, 개인화 불필요 (구글 Drive 저장·로그인은 다음 마일스톤 후보)
- 실시간 데이터 스트리밍 — 월 1회 업데이트로 충분한 투자 정보
- 자체 백엔드 서버(API·공개 서빙) — 사이트는 GitHub Pages 정적 호스팅 유지. 집 서버는 배치 실행·push 전용(Tailscale ssh만, 공개 서빙 없음)
- 모바일 네이티브 앱 — 반응형 웹으로 충분

## Context

- 도메인: `etfsave.life` (GitHub Pages + CNAME)
- 데이터 원천: KOFIA 공시 사이트 (dis.kofia.or.kr) — Selenium 스크래핑
- 종목 관리: Google Sheets + Google Apps Script Web App
- 배포: 집 서버 systemd timer가 ETL(09:00 KST)·시세 수집(14:30 KST) 실행 후 deploy key로 push → GitHub Pages 배포. GitHub Actions 일일 워크플로는 비활성(`server_ops.md`)
- 브라우저: 프레임워크 없는 바닐라 JS (의존성 최소화)
- Python 3.9, pandas, selenium, webdriver-manager

## Constraints

- **Tech Stack**: 바닐라 JS/HTML/CSS — 프레임워크 도입 금지, 의존성 최소화 원칙
- **Hosting**: 사이트는 GitHub Pages(정적 파일만, 서버 사이드 런타임 불가). ETL·시세 배치만 집 서버에서 실행
- **Data Source**: KOFIA 웹사이트 구조 변경에 취약 — Selenium 선택자 깨질 수 있음
- **Automation**: 서버 systemd timer(정전 시 Persistent 보정), 서버 키·비밀 값은 `~/.etf-env`만. 서버 deploy key·Tailscale 키 만료 관리 필요
- **Language**: 한국어 JSON 필드명 유지 — ETL 출력과 프론트엔드 키 일치 필요

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| 정적 사이트 + JSON 파일 | 서버 불필요, 무료 호스팅, CDN 자동 적용 | ✓ Good |
| GitHub Actions ETL | 무료 크론 대체, 코드와 데이터 동일 저장소 관리 | ✓ Good |
| Google Sheets 종목 관리 | 비개발자도 종목 추가/제거 가능한 관리 UI | ✓ Good |
| Selenium KOFIA 스크래핑 | 공개 API 없음, 웹 자동화만 가능 | ⚠️ Revisit — 사이트 변경 취약 |
| 바닐라 JS (프레임워크 없음) | 빌드 과정 없음, 로딩 속도 최적 | ✓ Good |
| 8개 언어 i18n | 동남아 투자자 포함 넓은 타겟 | ✓ Good |
| ETL 검증은 soft-warning (v1.1) | 데이터 손실 없이 파싱 버그 조기 감지 | ✓ Good |
| i18n innerHTML 유지 + SECURITY 주석 (v1.1) | 번역 JSON에 의도적 HTML | ✓ Good |
| CI에서 ETL 전 pytest 게이트 (v1.1) | KOFIA 형식 변경 즉시 감지 | ✓ Good |
| changelog 대량 보정 50% 기준 미기록 (v1.2) | 매핑 보정이 가짜 변동으로 남는 것 방지 | — Pending (업계 일괄 인하 시 재검토) |
| fee-history는 CI 단독 writer, pre-commit 동기화 없음 (v1.3) | 로컬 hook이 운영본으로 덮어쓰는 문제 회피 | ✓ Good |
| backfill 재기준화는 감지 기반만, 하드코딩 삭제 없음 (v1.3) | 05-27 오류는 그날 마지막 커밋 규칙으로 제거, 정상 이력 보존 | ✓ Good |
| 차트는 계단형 대신 monotone 곡선 (v1.3) | 사용자 디자인 선호; 오버슈트 없음, 정확한 날짜는 내역 리스트 | ✓ Good |
| changelog 정리는 CI에서 멱등 실행 (v1.2) | pre-commit hook이 운영본으로 덮어써 로컬 편집 무효 | ✓ Good |
| 결측은 0.0이 아닌 null, 프런트는 Number.isFinite 가드 (v1.4) | 가짜 0 수수료·가짜 최저 표시 방지 | ✓ Good |
| 신규 의존성 0 (stdlib + 브라우저 API) (v1.4) | 빌드 없는 정적 사이트 유지 | ✓ Good |
| 비교는 별도 정적 페이지 /compare/ (noindex), 선택은 sessionStorage (v1.4) | 기존 표 영향 최소화, 탭 간 유지 | ✓ Good |
| 계산기는 기준/비교 2개 대신 전 종목 순위표 (v1.4 UAT) | 사용자 요청: 3~4개 비교가 어려움 | ✓ Good |
| 파일 소유권 분리로 최대 병렬 실행, worktree 미사용 (v1.4) | OneDrive 환경 제약 | ✓ Good — `git commit --only` 필요 |

| 홈 서버(systemd timer)로 ETL·시세 이전 (v1.7) | GitHub Actions 의존 축소, Selenium 실행 환경 직접 통제 | ✓ Good — 서버 push(deploy key), 공개 서빙 없음, Pages 유지 |
| 평가금액 대시보드는 바닐라 JS, 로컬 저장 `pf_v1`, noindex (v1.6) | 의존성 0, 개인 보유 정보 서버 미전송 | ✓ Good — NAV-01 noindex 해석 소유자 수용 대기 |
| 공공데이터 종가를 `prices/`로 공개 커밋 (v1.6, 소유자 수용 2026-11-11) | 비영리·무광고 전제, 철회는 `prices/` 삭제 | ⚠️ Revisit — 재배포 약관 기관 확인 미결 |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-12 after v1.8 milestone started*
