# Dependency licences

The repository code, original lesson text and synthetic study-scores sample are licensed under MIT. Dependencies retain their upstream terms.

| Direct components | Upstream licences |
| --- | --- |
| React, React DOM, React Router, Vite, Tailwind CSS, Monaco, Monaco React wrapper, Three.js, AVR8js, QuickJS Emscripten | MIT |
| Lucide React | ISC |
| Vitest, jsdom, React Testing Library, frontend type packages, Vite plugins | MIT |
| TypeScript, Playwright | Apache-2.0 |
| FastAPI, SQLAlchemy, Pydantic, pwdlib, argon2-cffi, Pytest, python-multipart | MIT |
| Uvicorn, Scikit-learn, HTTPX | BSD-3-Clause |
| ReportLab | BSD-style, see the installed package licence |
| email-validator | Unlicense |

Direct package metadata was reviewed. Frontend package versions, dependency URLs and licence metadata are recorded in the npm lockfile. This review does not certify the obligations of every transitive dependency or optional board package. AVR8js and Webots assets are loaded from their respective packages. Arduino CLI and Webots are optional external installs. Board cores, models, firmware libraries, and 3D assets retain their own licences and are not bundled here.

The guided Arduino lab HEX files output from Arduino CLI 1.6.0 include Arduino AVR core 1.8.8 code. Upstream source and the core's LGPL terms are available in [ArduinoCore-avr 1.8.8](https://github.com/arduino/ArduinoCore-avr/tree/1.8.8). The corresponding application sketches are in `labs/arduino`. Rebuild and relink each program with `arduino-cli core install arduino:avr@1.8.8` and `arduino-cli compile --fqbn arduino:avr:uno --output-dir <directory> labs/arduino/<Project>`.
