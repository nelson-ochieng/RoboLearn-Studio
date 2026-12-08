# Architecture

The local application has a React client and a loopback FastAPI server. Vite proxies /api in development. A production build is served by FastAPI from the same origin. SQLAlchemy persists accounts, sessions, courses, enrolments, attempts, credentials, and projects. SQLite is the default. Configure DATABASE_URL to use another installed SQLAlchemy driver. Production schema migrations and PostgreSQL verification are future work.

- The learning service owns enrolment, ordering, grading, and certificate eligibility. The UI displays server decisions.
- The programming runtime is a QuickJS WebAssembly context in a disposable browser Worker. It exposes a bounded print function, never a browser or Node API. Other registry entries are editor-only until isolated adapters are available.
- AVR8js executes Intel HEX in the browser. GPIO, timers and serial are engine-driven. Hardware tooling is local and invoked by the operator from PowerShell.
- Webots runs a repository-owned world and controller in its own process. Three.js handles interactive browser visualisation separately.
- Training accepts bounded numeric CSV, creates a deterministic split, trains a real estimator in a short-lived process and stores metrics. The API never imports uploaded Python or runs learner source.
- The service worker caches the static application. Notes and source drafts are stored locally. Identity and assessed progress are server-owned.
