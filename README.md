# RoboLearn Studio

**Learn. Code. Build. Simulate. Train. Innovate.**

RoboLearn Studio is a local technology learning application. It includes assessed courses, a browser coding workspace, guided Arduino wiring labs with AVR firmware execution, a Webots controller project, a tabular machine-learning studio, and a chassis visualisation and export tool.

## Start on Windows 11

Install Git, Python 3.12 with the Windows launcher, Node.js 22 LTS, and VS Code. Open PowerShell in VS Code.

```powershell
git clone https://github.com/nelson-ochieng/RoboLearn-Studio.git
cd RoboLearn-Studio
.\scripts\Setup.ps1
.\scripts\Build.ps1
.\scripts\Start.ps1
```

Open [RoboLearn Studio](http://127.0.0.1:8000). Register a learner account and open Learning Paths. Press **Ctrl+C** in the server terminal to stop it. The first startup creates and seeds the local SQLite database.

For development, run `.\scripts\Start.ps1 -Development` in one terminal and `cd frontend; npm run dev` in a second terminal. Open [Vite](http://127.0.0.1:5173). The production build is required to exercise offline support.

If Windows blocks local scripts, open the file to review it, then invoke it using `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\Setup.ps1`. Apply the same one-process invocation to the build and startup scripts if needed. A system group policy can still take precedence.

## Interactive robotics workshop\n\nOpen **Robotics laboratory** to launch the guided obstacle-avoiding robot car workshop. It walks through 17 motor, power, Arduino and HC-SR04 connections, validates each selected destination, provides an editable Arduino sketch, and unlocks an instructional differential-drive simulation after the wiring and sketch checks pass. Download the sketch and compile it with Arduino CLI or Arduino IDE before flashing a physical board. The browser track is a learning model, not firmware execution; use the included Webots world for physics-based controller simulation. See [Hardware labs](docs/LABS.md) for the pin map and power-safety notes.\n\n## Guided tutorials and projects

Start in Learning Paths or open the JavaScript, Arduino, or Robotics tutorial from its academy. Use the topic list or the previous and next controls, run examples, then enrol to record checkpoint results. The Arduino and Robotics tutorials link directly to the matching digital input, analogue sensor, or ultrasonic lab. See [Hardware labs](docs/LABS.md) for the wiring and physical build procedure.

## Tests

```powershell
.\scripts\Test.ps1
.\scripts\Build.ps1
.\scripts\Test.ps1 -Browser
```

The tests use temporary SQLite databases. Browser tests install Chromium on first use. CI is configured for Windows and Linux. See [Testing](docs/TESTING.md).

## Local administration

From the repository root, open a separate PowerShell terminal and run:

```powershell
cd backend
..\.venv\Scripts\python.exe -m robo.manage admin learner@example.org
..\.venv\Scripts\python.exe -m robo.manage password learner@example.org
..\.venv\Scripts\python.exe -m robo.manage backup ../robolearn-backup.db
```

The admin command requires an existing account. Sign in and select **Teaching and admin** to publish courses, assign roles, and see aggregate activity. Recovery requires access to the installation owner’s OS account. The reset revokes existing sessions.

## Optional local tools

- **Ollama**. Start Ollama and set `$env:OLLAMA_MODEL = 'llama3.2:3b'` before starting the API. Choose an installed model and review the model’s own licence. The tutor sends requests only to the local Ollama endpoint.
- **Arduino**. Install Arduino CLI, run `arduino-cli core update-index` and `arduino-cli core install arduino:avr`, then use `.\scripts\Arduino.ps1`. The lab guide covers serial monitoring and firmware import.
- **Webots**. Install Webots R2025a and ensure Webots can find Python. Run `.\scripts\Webots.ps1` or pass the full executable path with `-WebotsPath`. Open the included world from the Webots UI if the executable is installed in another location.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [API and development](docs/DEVELOPMENT.md)
- [Hardware labs](docs/LABS.md)
- [Testing and troubleshooting](docs/TESTING.md)
- [Implemented scope and verification](docs/DELIVERY.md)
- [Dependency licences](docs/LICENCES.md)
- [Contributing](CONTRIBUTING.md)
- [MIT licence](LICENSE)
