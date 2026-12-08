# API and development

The root contains the React/Vite frontend, FastAPI backend, hardware labs, sample dataset, PowerShell scripts and GitHub Actions workflow. Use the repository root as your VS Code workspace. Start the API from the backend directory so CLI commands use the same database path.

FastAPI publishes interactive [OpenAPI documentation](http://127.0.0.1:8000/docs) and the JSON schema at `/openapi.json`. The UI invokes same-origin `/api` requests.

| Route | Purpose |
| --- | --- |
| `GET /api/health` | API and local capability status |
| `POST /api/auth/register`, `/login`, `/logout` | Argon2id credentials and revocable cookie-backed sessions |
| `GET /api/courses`, `GET /api/courses/{slug}` | Catalogue and lesson content |
| `POST /api/courses/{slug}/enrol` | Idempotent enrolment with prerequisite checks |
| `POST /api/courses/{slug}/lessons/{index}/answer` | Grade a lesson and advance audited progress |
| `GET /api/progress` | Enrolments, assessment history, and credentials |
| `GET /api/certificates/{code}`, `GET /api/certificates/{code}/pdf` | Public verification and authenticated owner download |
| `GET /api/projects`, `PUT /api/projects/{id}` | List and save personal multi-file projects. ID zero creates a project |
| `POST /api/training/preview`, `POST /api/training`, `GET /api/training` | Inspect CSV and train or list experiments |
| `POST /api/tutor` | Local Ollama with optional course context |
| `POST /api/staff/courses` | Publish a new course |
| `GET /api/admin`, `PUT /api/admin/users/{id}/{role}` | Counts, accounts, and role management |

## Data and boundaries

The API binds to loopback. Accounts, progress, projects, and experiments are saved under `backend/robo.db` by default. Public hosting, TLS termination, cross-device sync, household account separation, and a production migration pipeline require further work. Browser drafts and notes are shared by users of the same browser profile.

The JavaScript worker uses QuickJS WebAssembly, a memory limit of 16 MiB, a 256 KiB guest stack, an interrupt handler, and a five-second outer worker deadline. Guest JavaScript receives a print function only. The editor supplies diagnostics for the languages it supports. Multi-file projects persist as source files, with JavaScript execution limited to the active file.

Training uses a 40-second subprocess deadline, one job per API process, bounded CSV input, one numerical compute thread and bounded estimator parameters. It is a synchronous local experiment with a busy indicator. Model export uses numeric JSON, including coefficients or tree nodes where applicable. The editor has no server-side native executor. Future native adapters must supply a separate, restricted runtime.

Run `npm audit --omit=dev` for the installed frontend lockfile. A Python dependency audit can be run from an activated development environment using `pip-audit -r backend/requirements.txt` after installing the separate audit tool.
