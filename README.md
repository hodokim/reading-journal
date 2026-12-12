# 읽고 남긴 글

어떤 책을 읽었고 무슨 생각을 했는지 오래 남겨 두고 싶어서 만든 개인 독서 기록장입니다. 최신 글은 첫 문단으로 소개하고, 지난 글은 제목과 날짜를 보고 고를 수 있습니다. 글은 한 단으로 읽어 내려갑니다.

![구현된 홈 화면](docs/home-implemented.png)

[구현된 모바일 본문 화면](docs/mobile-implemented.png)

## 실행

Node.js 24와 npm을 사용합니다.

```sh
npm ci
npm run dev
```

브라우저에서 [로컬 사이트](http://localhost:3000)를 엽니다.

## 글과 화면이 연결되는 방식

`content/reviews/`의 마크다운 파일 하나가 독후감 한 편입니다. 파일명은 주소가 됩니다. `demian.md`의 글 제목을 수정해도 주소는 `/reviews/demian`입니다.

`src/lib/reviews/`가 글을 읽고 확인합니다. Next.js App Router의 `src/app/`은 빌드할 때 같은 데이터로 홈, 본문과 사이트맵을 생성합니다. 독자는 링크를 열자마자 HTML에서 본문을 읽을 수 있습니다. 첫 독후감을 추가하기 전에는 홈에 ‘아직 등록된 독후감이 없습니다.’가 표시됩니다. 위 스크린샷의 글은 디자인 검토용 예시입니다.

### 독후감 추가

`content/reviews/my-reading.md`를 다음과 같이 작성하고 빌드합니다.

```markdown
---
title: "처음 읽었을 때 지나쳤던 문장"
bookTitle: "책 이름"
author: "책 저자"
publishedAt: "2026-12-12"
summary: "다시 읽다가 눈에 들어온 문장에 대한 기록."
---

독후감 첫 문단을 씁니다. 이 문단은 최신 글일 때 홈에 표시됩니다.
```

## 검증과 배포

```sh
npm run lint
npm run typecheck
npm run build
npm start
```

빌드가 글 형식을 함께 검사합니다. 브라우저 인수 테스트는 프로덕션 빌드 후 `npx playwright install chromium`과 `npm test`로 실행합니다. Vercel에서 GitHub 저장소를 Next.js 프로젝트로 연결하고 운영 브랜치를 `main`으로 지정합니다. Vercel이 제공하는 운영 도메인을 기본값으로 사용합니다. 도메인을 지정하려면 `SITE_URL`에 원점(예시 `https://example.com`)을 설정합니다. Preview는 noindex로 응답합니다. [운영 사이트](https://reading-journal-blue.vercel.app/)

[요구사항](docs/01-요구사항-정의서.md) · [기능](docs/02-기능-정의서.md) · [화면](docs/03-화면-정의서.md) · [작업 지침](AGENTS.md)

웹 글쓰기는 2단계에서 구현할 예정입니다. 현재는 마크다운을 직접 추가해 글을 관리합니다.
