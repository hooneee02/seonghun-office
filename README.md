# 성훈님 비서실

성훈 님을 위한 커스텀 비서실 대시보드입니다. 빌드 없이 열리는 정적 사이트예요.

- 배포 주소: https://hooneee02.github.io/seonghun-office/
- 저장소: https://github.com/hooneee02/seonghun-office (public, `main` 브랜치 루트에서 GitHub Pages 배포)
- 검색엔진 노출 방지: `<meta name="robots" content="noindex, nofollow">` + `robots.txt`

## 구성

```
index.html          # 화면 골격 (탭 6개)
assets/styles.css   # 파스텔 클레이 테마 스타일
assets/app.js       # 인터랙션 + localStorage 저장 로직
assets/office-clay.jpg   # 클레이 스타일 오피스 맵 (AI 생성)
assets/office-basic.jpg  # 기본 스타일 오피스 맵 (AI 생성)
tools/validate.py   # 정적 검증 스크립트
```

## 탭

| 탭 | 내용 |
| --- | --- |
| 오피스맵 | 3개 방(지휘실·대회의실·라운지) 맵, 기본/클레이 스타일, 움직임 ON/OFF, 방 상태 팝업 |
| 회의실 | 방 선택 · 발신자 선택 · @멘션 · 메시지 전송과 시뮬레이션 응답 · 지시 복사 + `pickle://` 앱 열기 |
| 작업실 | 두 비서에게 일 분배 (추가·담당 이동·상태 변경·삭제), 진행률 |
| 비서현황 | 비서 2명 소개와 주요 D-Day 자동 계산 |
| AI한도 | 본계정/부계정 사용량·크레딧 수동 기록 |
| 메모 | 빠른 메모 (추가·고정·완료·삭제) |

## 저장

모든 기록은 브라우저 `localStorage`(`seonghunOffice.v1`)에만 저장됩니다. 서버로 보내지 않고,
계정·개인정보(학번, 생년월일, 전화번호, 주소, 계좌, 이메일)는 담지 않았습니다.

## 검증

```bash
python3 tools/validate.py
```

HTML 태그 구조, 자산 경로, JS 문법(esprima), DOM id 참조, CSS 중괄호, 개인정보 패턴을 검사합니다.
