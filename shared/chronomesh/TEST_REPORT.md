# ChronoMesh v0.4.0 테스트 보고서

## 실행 결과
- 기존 암호/코어 단위 테스트: 22/22
- 기존 모의 네트워크 통합: 13/13
- 구형 호환 계층 회귀 테스트: 14/14 (구형 위임 테스트 포함, 사용자용 strict 모드에서는 방장 종료 정책 적용)
- 신규 strict 모의 네트워크 통합: 11/11 (`tests/v04.mjs`)
- 범퍼 아레나 회귀: 9/9
- 실제 Chromium 격리 DOM 테스트: 통과 (`tests/admission-ui.py`). 모달 코드의 모듈 import만 대체하여 네트워크 없이 검사. 소개문 XSS, 연속 클릭 차단, 다음 모달 초기 잠금 확인.
- 실제 게임 HTML의 인라인 JavaScript 구문 검사: 통과.

신규 테스트는 실제 Web Crypto와 모의 MQTT/RTC를 사용. 실제 Chromium 게임 페이지 탐색은 관리자 정책(net::ERR_BLOCKED_BY_ADMINISTRATOR)에 의해 차단되어 게임 전체 UI, 실제 WebRTC 및 공개 MQTT 접속은 미검증. 휴대폰 실기기 테스트와 전문 보안 감사 미실시. 암호화 안전성과 인터넷 게임 성능을 보증하지 않음.

## 재현
ARCADE 루트에서 Node 22 이상:
```
node shared/chronomesh/tests/unit.mjs
node shared/chronomesh/tests/integration.mjs
node shared/chronomesh/tests/arcade-adapter.mjs
node shared/chronomesh/tests/v04.mjs
node games/bumper-arena/tests/arena-test.mjs
python shared/chronomesh/tests/admission-ui.py
```
마지막 테스트는 Playwright와 Chromium 필요.
