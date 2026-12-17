# Starter Kit

Next.js 16 (App Router), TypeScript, Tailwind CSS, shadcn/ui 기반의 웹 개발 스타터킷입니다. 레이아웃, 다크 모드, 폼 검증, 대시보드 예제가 미리 구성되어 있어 기능 개발에 바로 집중할 수 있습니다.

## 기술 스택

| 영역          | 라이브러리                                                 |
| ------------- | ---------------------------------------------------------- |
| 프레임워크    | Next.js 16 (App Router, cacheComponents), React 19         |
| 언어          | TypeScript (strict)                                        |
| 스타일        | Tailwind CSS 4, shadcn/ui (base-nova 스타일, Base UI 기반) |
| 아이콘        | lucide-react                                               |
| 다크 모드     | next-themes                                                |
| 폼/검증       | React Hook Form, Zod, @hookform/resolvers                  |
| 토스트        | sonner                                                     |
| 커스텀 훅     | usehooks-ts                                                |
| 환경변수 검증 | @t3-oss/env-nextjs                                         |
| 포맷팅        | Prettier, prettier-plugin-tailwindcss                      |

## 시작하기

```bash
npm install
cp .env.example .env.local   # Windows는 copy .env.example .env.local
npm run dev                  # http://localhost:3000
```

주요 스크립트

| 명령                   | 설명                           |
| ---------------------- | ------------------------------ |
| `npm run dev`          | 개발 서버 실행                 |
| `npm run build`        | 프로덕션 빌드 (타입 검사 포함) |
| `npm run start`        | 빌드 결과 실행                 |
| `npm run typecheck`    | `tsc --noEmit` 타입 검사       |
| `npm run lint`         | ESLint 검사                    |
| `npm run format`       | Prettier로 전체 포맷           |
| `npm run format:check` | 포맷 검사만 수행               |

## 폴더 구조

컴포넌트는 계층별로 나누어 두었습니다. 위에서 아래로 갈수록 더 구체적입니다.

```
app/                      # L5 라우트
  layout.tsx              # 루트 레이아웃 (폰트, 테마, 토스트, 툴팁)
  not-found.tsx           # 404
  error.tsx               # 오류 경계
  loading.tsx             # 로딩 스켈레톤
  (marketing)/            # 공개 페이지 (헤더 + 푸터)
    layout.tsx
    page.tsx              # 랜딩 (/)
    form-example/page.tsx # 폼 예제 (/form-example)
  (dashboard)/            # 대시보드 (사이드바 + 상단 바)
    layout.tsx
    dashboard/page.tsx    # 대시보드 (/dashboard)
components/
  ui/                     # L1 shadcn 원자 컴포넌트 (CLI로 추가, 가급적 수정하지 않음)
  common/                 # L2 범용 블록 (Logo, ThemeToggle, CopyButton, PageHeader, ConfirmDialog 등)
  layout/                 # L3 구조 (Container, SiteHeader, SiteFooter, AppSidebar, AppHeader 등)
  sections/               # L4 랜딩 섹션 (Hero, Features, TechStack, Cta)
  forms/                  # L4 폼 (ContactForm)
  dashboard/              # L4 대시보드 (ItemList)
  providers/              # 전역 프로바이더 (ThemeProvider)
config/                   # 사이트 설정, 랜딩/대시보드 데이터 (목업)
hooks/                    # 프로젝트 훅 (use-mobile은 usehooks-ts 기반)
lib/
  utils.ts                # cn() 클래스 병합
  validations/            # Zod 스키마
  api/                    # 서버 전송 함수 (현재 목업)
env.ts                    # 환경변수 타입/검증
```

## 자주 쓰는 작업

### 새 shadcn 컴포넌트 추가

```bash
npx shadcn@latest add dialog
```

`components/ui/`에 파일이 생성됩니다. 이 shadcn 버전은 Radix가 아니라 Base UI 기반이므로 `asChild` 대신 `render` prop을 사용합니다.

```tsx
<Button render={<Link href="/dashboard" />}>대시보드</Button>
```

### 메뉴 바꾸기

`config/site.ts`의 `mainNav`(공개 페이지)와 `dashboardNav`(대시보드)만 수정하면 헤더, 푸터, 사이드바에 함께 반영됩니다.

### 폼 추가하기

1. `lib/validations/`에 Zod 스키마를 작성합니다.
2. `components/forms/`에서 `useForm({ resolver: zodResolver(schema) })`와 `Controller` + `Field`로 필드를 구성합니다. `components/forms/contact-form.tsx`를 참고하세요.
3. 서버 전송은 `lib/api/`의 함수에서 처리합니다.

### 환경변수

`env.ts`에서 검증합니다. 새 변수를 추가하려면 `client` 또는 `server` 항목과 `runtimeEnv`에 같이 등록하고, `.env.example`에도 적어 둡니다.

## 주의 사항

- `next.config.ts`에서 `cacheComponents`가 켜져 있습니다. 레이아웃이나 페이지 최상위에서 `cookies()`, `headers()`, `searchParams`를 읽으면 빌드가 실패할 수 있으니 필요한 부분만 `Suspense`로 감싸세요.
- 대시보드 데이터(`config/dashboard.ts`)와 문의 전송(`lib/api/contact.ts`)은 목업입니다. 실제 데이터 연동 시 해당 파일만 교체하면 됩니다.
- 테마 색상은 `app/globals.css`의 CSS 변수(`:root`, `.dark`)에서 바꿉니다.

## 배포

Vercel에 배포하는 가장 쉬운 방법은 저장소를 연결하는 것입니다. 배포 환경에 `NEXT_PUBLIC_SITE_URL`을 설정하세요.

자세한 내용은 [Next.js 배포 문서](https://nextjs.org/docs/app/building-your-application/deploying)를 참고하세요.
