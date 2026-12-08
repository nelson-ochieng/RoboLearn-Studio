# Local delivery and verification

## Implemented workflows

| Area | Delivery |
| --- | --- |
| Learning | Registration, Argon2id login, logout, local password recovery, profiles, role checks, enrolment, persisted progress, prerequisite gates, quizzes, and certificate PDFs with verification IDs. Nine Explorer courses contain 26 original assessed lessons, including ordered JavaScript, Arduino and robotics tutorials. |
| Programming | Monaco with a 22-language selection, multi-file editing, local drafts, a saved portfolio, GitHub links, file and project export, executable JavaScript, and practice checks in a QuickJS Worker. |
| Electronics | Real AVR execution for Uno and classic Nano, configurable LED, button, potentiometer and HC-SR04 wiring, compiled example firmware, serial output, and an Arduino CLI script and PlatformIO sample. |
| Robotics and 3D | Three.js differential-drive visualisation, adjustable chassis geometry with STL export, and a self-contained Webots world and controller with measured encoder and position output when run. |
| AI | Numeric CSV preview and cleaning, holdout evaluation, six Scikit-learn estimators, saved experiments, fresh predictions, model JSON export, real MLP loss, and optional local Ollama tutoring. |
| Administration and offline | Instructor course publication, administrator role assignment and aggregate counts, SQLite backup, PWA shell, downloadable lesson packs, and local notes and coding drafts. |

## Verification

- Pytest passed 12 tests, including real training with every estimator, persisted progress, authorisation, graded lessons, certificate generation, and experiment ownership.
- Vitest passed 10 tests with an Arduino CLI compiled Uno sketch, including actual AVR UART output, LED transitions, ADC conversions, ultrasonic pulse timing and miswired inputs. The compiled sketch test is optional when Arduino CLI is unavailable.
- Six Playwright tests exercise the built application, including registration, course completion, certificate download, training, browser JavaScript, AVR execution, inline tutorial examples, Arduino rewiring and offline lesson packs.
- TypeScript and Vite completed the production build. The build reports large Monaco and application bundles. npm production audit and Python dependency audit reported no known vulnerabilities for their tested resolutions.
- Arduino CLI 1.6.0 compiled the Uno Blink sketch and all three guided sensor sketches using Arduino AVR core 1.8.8. Physical upload, non-Uno board compilation and PlatformIO execution require separate hardware or tooling verification.
- Webots R2025a opened the included world in the test environment. The environment blocked the simulator’s local controller socket, so controller output could not be verified. Run the interactive or batch lab on a Webots installation that supports local controller IPC.
- Windows scripts and the Windows/Linux CI matrix are supplied. Local tests were run on Linux. Windows and live Ollama results depend on the target installation.

## Scope still open

The 22 editor languages currently include one executable runtime, JavaScript. Full curricula for those languages, levels 2–6 seed content, native sandboxed runtimes, advanced CAD, a free-form circuit editor and analogue simulation, ROS 2/Gazebo, additional robotics projects, PyTorch/TensorFlow/vision/NLP labs, written and practical grading, submissions and assignments, a full content management system, offline progress reconciliation, and production PostgreSQL migration verification remain open. Guided project briefs, calculators and introductory lessons cover the starter tracks.

See the root README for setup, start, build, test and optional engine commands.
