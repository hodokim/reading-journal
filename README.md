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

## 작성자 로그인과 웹 발행

홈 하단의 **글쓰기**를 누른 뒤 GitHub로 로그인합니다. Vercel 배포별 주소에서 눌러도 운영 도메인의 작성자 화면이 열립니다. 서버에서 지정한 작성자 계정만 글을 발행할 수 있습니다. 발행하면 `main`에 마크다운 파일이 커밋되고 Vercel이 새 배포를 시작합니다. 저장에 성공하고 운영 주소에서 본문이 확인되면 읽기 링크가 나타납니다. [작성자 화면](https://reading-journal-blue.vercel.app/admin/write)

운영 환경에서는 다음 설정이 필요합니다.

1. GitHub **Settings → Developer settings → OAuth Apps**에서 앱을 등록합니다. 홈페이지는 운영 주소, 콜백은 `https://reading-journal-blue.vercel.app/api/auth/callback/github`입니다.
2. 같은 GitHub 소유자 계정에서 `hodokim/reading-journal` 하나만 선택해 **Contents: Read and write** 권한을 가진 fine-grained 토큰을 만듭니다. 이 토큰으로 만든 커밋의 작성자가 Vercel Hobby 프로젝트의 소유자와 연결되어 있어야 자동 배포가 됩니다.
3. Vercel 프로젝트 **Settings → Environment Variables**의 Production에 아래 값을 등록하고 다시 배포합니다. 로그인용 비밀값과 GitHub 쓰기 토큰은 서버에서만 사용합니다.

| 이름 | 값 |
|---|---|
| `SITE_URL`, `AUTH_URL` | `https://reading-journal-blue.vercel.app` |
| `AUTH_SECRET` | 서버 세션 서명을 위한 무작위 비밀값. `npx auth secret`으로 생성할 수 있습니다. |
| `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` | GitHub OAuth App의 Client ID와 Client Secret |
| `JOURNAL_OWNER_GITHUB_ID` | 생략 시 `57591576` (hodokim의 GitHub 사용자 ID) |
| `JOURNAL_GITHUB_REPOSITORY` | 생략 시 `hodokim/reading-journal` |
| `JOURNAL_GITHUB_TOKEN` | 2번에서 만든 저장소 전용 토큰 |

작성자로 로그인하면 발행 설정과 관계없이 글을 입력할 수 있습니다. 토큰이 비어 있으면 화면에 필요한 변수 이름을 표시하고 발행 버튼을 비활성화합니다.

로컬에서 실제 GitHub 로그인을 확인하려면 별도의 OAuth App을 등록하고 `AUTH_URL`과 `SITE_URL`을 로컬 원점으로 지정합니다. Playwright 발행 테스트는 테스트 세션과 가짜 GitHub 응답을 사용합니다. 테스트를 실행해도 GitHub 저장소에 커밋이 생기지 않습니다.
