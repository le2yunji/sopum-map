# 소품지도

소품샵, 가챠샵, 굿즈샵을 찾고 좋아요, 보관 폴더, 방문 기록과 코스로 관리하는 모바일 웹 서비스.

- `frontend/` — Next.js 화면과 Storybook
- `backend/` — Express API와 MongoDB
- `packages/` — 두 앱이 함께 쓰는 `@sopum-map/shared` 패키지

## 로컬에서 실행하기

1. [.nvmrc](.nvmrc)의 Node.js 24와 [package.json](package.json)의 `packageManager`에 지정된 pnpm을 준비한다.
2. 저장소 루트에서 의존성을 설치하고 공용 패키지를 빌드한다. 두 앱이 이 빌드 결과를 사용한다.

   ```bash
   pnpm install --frozen-lockfile
   pnpm --dir packages build
   ```

3. [프론트엔드 예시](frontend/.env.example)와 [백엔드 예시](backend/.env.example)를 복사한다. 아래 명령은 설정 파일이 없을 때 실행한다.

   ```bash
   cp -n frontend/.env.example frontend/.env.local
   cp -n backend/.env.example backend/.env
   ```

   - 백엔드는 실행 중인 개발용 MongoDB와 카카오 로그인 설정이 필요하다. 카카오 개발자 콘솔에 `KAKAO_REDIRECT_URI`와 같은 주소를 등록한다.
   - 프론트엔드의 API 주소는 `http://localhost:4000/api`, 백엔드의 `CLIENT_ORIGIN`은 `http://localhost:3000`이 기본 예시다. 쿠키를 쓰는 로그인 흐름을 확인할 때는 양쪽 주소에서 `localhost`와 `127.0.0.1`을 섞지 않는다.
   - 지도, 도보 경로, 이미지 업로드에 필요한 추가 설정은 각 예시 파일의 주석을 참고한다.

4. 루트에서 터미널 두 개를 열고 백엔드와 프론트엔드를 각각 실행한다.

   ```bash
   pnpm --dir backend dev
   pnpm --dir frontend dev
   ```

5. [백엔드 상태 확인](http://localhost:4000/api/health)에서 `ok: true`가 나오는지 확인하고 [프론트엔드](http://localhost:3000)를 연다.

## 작업과 검증

| 작업 | 루트에서 실행할 명령 |
| --- | --- |
| 프론트엔드 검사 및 단위 테스트 | `pnpm --dir frontend lint`, `pnpm --dir frontend test:unit` |
| 프론트엔드 빌드 | `pnpm build:frontend` |
| Storybook 실행 | `pnpm --dir frontend storybook` |
| Storybook 브라우저 테스트 | `pnpm --dir frontend exec playwright install chromium` 후 `pnpm --dir frontend exec vitest --project storybook --run` |
| 백엔드 테스트와 빌드 | `pnpm --dir backend test`, `pnpm --dir backend build` |

자동 검사 순서와 테스트용 환경변수 예시는 [GitHub Actions CI](.github/workflows/ci.yml)에서 확인한다.

## 계정 이전 체크리스트

- [ ] 기존 작업 폴더에서 `git status --short --branch`와 `git worktree list`를 확인한다. 새 환경에서 이어갈 브랜치와 미커밋·미추적 파일을 확인하고, 다시 복제할 경우 필요한 변경을 옮길 방법을 정한다. 원격 브랜치로 넘길 때는 비밀값이 포함되지 않았는지 확인한다.
- [ ] 새 계정에서 GitHub 저장소, 대상 브랜치, 이슈와 PR을 열 수 있는지 확인한다. 작업을 시작할 이슈나 PR과 남은 항목을 새 Codex 채팅에 전달한다. 디자인 작업이면 필요한 Figma 파일 접근 권한도 확인한다.
- [ ] 새 Codex에서 저장소 루트를 연다. [AGENTS.md](AGENTS.md)로 작업 규칙을, [MEMORY.md](MEMORY.md)로 구조를 확인한다. 프론트엔드 작업은 [frontend/AGENTS.md](frontend/AGENTS.md)도 읽는다.
- [ ] 프로젝트 파악이 필요하면 저장소에 포함된 [sopum-map-context 스킬](.agents/skills/sopum-map-context/SKILL.md)을 사용한다. 계정이나 머신에 따로 설치한 스킬·플러그인·연결 도구는 필요한 것만 새 환경에서 다시 설정한다.
- [ ] 새 환경에서 개발용 MongoDB와 카카오 로그인 설정을 준비한다. 작업 범위에 따라 네이버 지도, TMAP, AWS S3 설정에 접근할 수 있는지 확인한다. 실제 값은 승인된 비밀 저장소에서 받아 로컬 설정 파일에 넣고, Git이나 채팅에 붙여 넣지 않는다.
- [ ] 운영 업무도 이어받는다면 필요한 GitHub Actions와 AWS 접근 권한을 확인한다. 배포 환경과 복구 절차는 [백엔드 배포 문서](docs/backend-ec2-deployment.md)를 참고한다.
- [ ] 새 환경에서 공용 패키지를 빌드하고 두 서버를 실행한다. 상태 확인 주소와 작업 대상 화면이 열리는지 확인한다.
