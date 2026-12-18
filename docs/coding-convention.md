# Coding Convention – LostLink

## 1. Required tools

| Tool         | Scope                         | Config                           | Command                                   | CI                                        |
| ------------ | ----------------------------- | -------------------------------- | ----------------------------------------- | ----------------------------------------- |
| Prettier     | Whole repo (JS, JSX, MD)      | `.prettierrc`, `.prettierignore` | `npm run format` / `npm run format:check` | Job `Format (prettier)`                   |
| EditorConfig | Whole repo                    | `.editorconfig`                  | Applied by the editor                     | –                                         |
| oxlint       | `backend/`, `frontend/`       | `.oxlintrc.json` in each folder  | `npm run lint` in each folder             | Job `Backend (lint)`, `Frontend (lint …)` |
| jscpd        | `backend/src`, `frontend/src` | `.jscpd.json`                    | `npm run duplication:check`               | Job `Duplication (jscpd)`                 |
| gitleaks     | Git history                   | Default                          | –                                         | Job `Secret scan (gitleaks)`              |

Run the CI checks locally with `npm run ci` (at the repo root): format, duplication, lint, backend
tests, frontend unit tests, build, E2E and audit. Only the Docker image scan and the secret scan run
on GitHub alone.

**Duplication target: at most 3%** of the lines in `backend/src` and `frontend/src` (tests are not
counted). `jscpd` exits with an error above the threshold, so CI blocks the PR; the HTML report is
uploaded as the `jscpd-report` artifact.

**Lint target: 0 errors, 0 warnings.** The `lint` script runs `oxlint --deny-warnings`, so a single
warning fails the command and CI blocks the PR. Backend-specific rules (`backend/.oxlintrc.json`):

- `no-unused-vars`: unused variables or parameters are errors; prefix the name with `_` to keep one.
- `eqeqeq`: always use `===`/`!==`; only `== null` is allowed, to check `null` and `undefined` at once.
- `no-var`, `prefer-const`: no `var`; declare variables that are never reassigned with `const`.

Do not disable a rule with an `oxlint-disable` comment without stating the reason.

## 2. Formatting

Decided by Prettier and EditorConfig, so **formatting is not discussed in review**:

- 2-space indentation, LF line endings, UTF-8, final newline.
- No semicolons; single quotes `'...'`.
- Maximum line length of 100 characters.
- ES5 trailing commas (multi-line arrays and objects).
- Arrow functions always wrap parameters in parentheses: `(x) => x * 2`.

## 3. Naming

### 3.1. Identifiers

| Kind                                     | Style              | Example                              |
| ---------------------------------------- | ------------------ | ------------------------------------ |
| Variables, functions, parameters         | camelCase          | `listPosts`, `accessToken`           |
| React components, models, classes        | PascalCase         | `PostCard`, `PostLike`, `ApiError`   |
| Module-level constants                   | UPPER_SNAKE_CASE   | `COMMENT_MAX`, `HCM_CITY_ID`         |
| React hooks                              | `use` + PascalCase | `usePostFeed`, `useInfiniteScroll`   |
| Booleans                                 | `is/has/can…`      | `isForm`, `hasMore`                  |
| Required but unused parameters/variables | `_` prefix         | `errorHandler(err, req, res, _next)` |

Identifiers (variables, functions, files) are written in **English**.

### 3.2. File names

**Backend** (`backend/src/`):

| Folder                   | Convention                    | Example                               |
| ------------------------ | ----------------------------- | ------------------------------------- |
| `models/`                | PascalCase, singular noun     | `Post.js`, `PostLike.js`              |
| `controllers/`           | `<resource>Controller.js`     | `postController.js`                   |
| `services/`              | `<resource>Service.js`        | `postService.js`, `emailService.js`   |
| `routes/`                | `<resource>Routes.js`         | `postRoutes.js`                       |
| `middleware/`            | camelCase                     | `authMiddleware.js`, `rateLimiter.js` |
| `middleware/validation/` | `<resource>Validation.js`     | `postValidation.js`                   |
| `utils/`                 | camelCase (class: PascalCase) | `asyncHandler.js`, `ApiError.js`      |
| `tests/`                 | kebab-case + `.test.js`       | `create-post.test.js`                 |

**Frontend** (`frontend/src/`):

| Folder          | Convention                     | Example                            |
| --------------- | ------------------------------ | ---------------------------------- |
| `pages/`        | PascalCase + `Page.jsx` suffix | `HomePage.jsx`, `EditPostPage.jsx` |
| `components/`   | PascalCase `.jsx`              | `PostCard.jsx`, `FeedFilters.jsx`  |
| `hooks/`        | `useXxx.js`                    | `usePostFeed.js`                   |
| `api/`          | camelCase, plural, by resource | `posts.js`, `notifications.js`     |
| `lib/`, `data/` | camelCase                      | `passwordRules.js`, `homeFeed.js`  |
| `tests/unit/`   | camelCase + `.test.js`         | `passwordRules.test.js`            |
| `tests/e2e/`    | kebab-case + `.spec.js`        | `compose-post.spec.js`             |

Files containing JSX use `.jsx`; plain logic files use `.js`.

## 4. Backend

### 4.1. Layers

A request passes through the layers in order, and **each layer does only its own job**:

```
routes → middleware (auth, rate limit, validation) → controller → service → model
```

| Layer          | Does                                                        | Does not                                 |
| -------------- | ----------------------------------------------------------- | ---------------------------------------- |
| `routes/`      | Declares paths, wires middleware and controllers            | Contain logic                            |
| `middleware/`  | Authentication, authorization, rate limiting, validation    | Run business queries                     |
| `controllers/` | Reads input from `req`, calls a service, sends the response | `require` models, contain business logic |
| `services/`    | Business logic, model queries, throws `ApiError`            | Touch `req`/`res`                        |
| `models/`      | Mongoose schemas, indexes, data constraints                 | Call services                            |

### 4.2. Modules

- The backend uses **CommonJS** (`require` / `module.exports`). Do not mix in `import`/`export`.
- `require` order: external packages first, a blank line, then internal modules.
- Each file exports an object of named functions: `module.exports = { listPosts, getPost }`.

### 4.3. Input validation

- Use `express-validator`. Rule sets live in `middleware/validation/<resource>Validation.js` and their
  names end with `Rules` (`createPostRules`, `commentBodyRules`).
- Always follow a rule set with the `validate` middleware, which returns 422 with per-field `details`.
- Length and value limits are named constants (`COMMENT_MAX`), never literal numbers inside rules.

### 4.4. Error handling and response format

- Wrap controllers in `asyncHandler`; **do not** write `try/catch` just to forward errors.
- Throw business errors with `ApiError` (`ApiError.notFound(...)`, `ApiError.forbidden(msg, code)`…).
  Services never call `res.status(4xx).json(...)` themselves.
- All errors end up in `errorMiddleware`: only 5xx errors are logged and sent to Sentry; in production
  the response never includes `stack` or the name of a duplicated field.
- Success response: `{ success: true, data }`.
- Error response: `{ success: false, message, code?, details? }`.

## 5. Frontend

- The frontend uses **ES modules** (`import`/`export`).
- Components are functions, `export default function ComponentName()`, one main component per file.
- Follow the Rules of Hooks (oxlint enforces it as an `error`). Logic shared across pages goes into a
  hook in `hooks/`.
- **Call the API only through `src/api/*`**, which uses the shared client `src/lib/api.js` (attaches the
  token, refreshes it, normalizes errors into `ApiError`). Never call `fetch` directly in a component.
- Show field errors under their inputs using `error.fieldErrors`.
- Folders are split by user role: `user/`, `moderator/`, `admin/`; shared parts go in `common/` or
  `backoffice/`.
- Styling uses Tailwind CSS; combine conditional classes with the `cx` helper.

## 6. Configuration and secrets

- In the backend, environment variables (`.env`) are read only in `src/config/env.js`; other files get
  values from the `env` object it exports instead of reading `process.env` directly.
- The frontend only uses `VITE_`-prefixed variables through `import.meta.env`.
- Never commit `.env`. When adding a variable, update `.env.example` and the README.
- Never hard-code API keys, passwords or tokens in code or tests.

## 7. Git and pull requests

- **Branches:** `<type>/<short-description>`, e.g. `feat/post-draft`, `fix/login-redirect`,
  `ci/e2e-cache`. Never commit directly to `main`.
- **Commits:** follow [Conventional Commits](https://www.conventionalcommits.org/), in English, imperative
  mood: `<type>(<scope>): <description>`. Types: `feat`, `fix`, `refactor`, `test`, `docs`, `style`,
  `chore`, `ci`.

  ```
  feat(posts): edit, delete and close own posts
  test(e2e): make home feed scroll test independent of seed size
  ```

- **Pull requests:** fill in `.github/pull_request_template.md` and get at least one approving review.

## 8. Testing

- Backend tests use `node:test`, `node:assert/strict` and Supertest. Frontend unit tests
  use Vitest in the Node environment; E2E tests use Playwright.

### Test layers and locations

| Layer          | Folder                                      | Scope                                                                                                                  |
| -------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Unit           | `backend/tests/unit`, `frontend/tests/unit` | Test a function or small module in isolation.                                                                          |
| API            | `backend/tests/api`                         | Test HTTP endpoints, request/response behavior, authentication and authorization.                                      |
| Integration    | `backend/tests/integration`                 | Test services, models, seeds and database working together; HTTP may be used to set up or observe an integration flow. |
| E2E/UI         | `frontend/tests/e2e`                        | Test user flows through the browser interface.                                                                         |
| Non-functional | `backend/tests/non-functional`              | Test focused properties such as input security and access limits.                                                      |

API and Integration are separate layers: API tests verify endpoint behavior over HTTP; Integration
tests verify collaboration among backend components. Place HTTP tests in Non-functional when their
primary goal is to verify a non-functional property such as security. Frontend has no separate API
or Integration suite; browser flows belong in E2E/UI. The `tests/helpers` and `tests/setup`
directories contain shared utilities and configuration, not test cases.

Do not duplicate the same test case across layers. Assign each scenario to the layer that owns the
behavior being verified; tests in other layers must cover distinct behavior at their own level.

Run individual backend groups from `backend/`:

```text
npm run test:unit
npm run test:api
npm run test:integration
npm run test:non-functional
npm test
```

`npm test` runs all backend tests. Run frontend groups from `frontend/`:

```text
npm run test:unit
npm run test:e2e
```

- Group related tests with `describe` (`test.describe` in Playwright). Test names state
  the condition and expected behavior; descriptions may be written in Vietnamese.
- Changes to business logic include tests for relevant success, invalid input, boundary
  and permission cases. Business logic bug fixes include a new or updated regression test.
- Tests run independently and reuse existing fixtures/helpers. Shared seed data may be
  read, but tests must isolate their changes. Backend `node:test` tests needing a database
  use `useTestDb()`; E2E uses its own database setup.
- Mock dependencies outside the behavior being tested. Reset mock calls and changed
  implementations between tests; restore fake timers after use.
- E2E tests use the shared fixtures from `tests/helpers/auth.js`. Prefer `getByRole`,
  `getByLabel` and assertions that wait and retry over fixed delays.
- Run relevant tests before opening a pull request. Do not skip tests or weaken
  assertions just to make CI pass.
