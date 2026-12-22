# 다홈 웹 데모

https://dasi-jibeuro-care.pages.dev/

신청과 배정, 토스페이 결제·취소, 카카오 알림톡을 한 기기에서 시연하는 정적 웹 앱입니다. 실제 결제나 메시지 발송은 없습니다. 보호자와 관리자 화면은 같은 브라우저의 로컬 저장소를 사용합니다. 실제 개인정보를 입력하지 마세요.

Node.js 20 이상에서 `npm ci` 후 `npm run build`를 실행합니다. Cloudflare Pages는 main에서 이 명령을 실행하고 `out/`만 배포합니다. `demo/`의 지정 파일과 Pretendard, Hahmlet 폰트만 포함합니다. 이전 Next.js 화면과 상담 폼은 빌드 대상에서 제외했습니다.
