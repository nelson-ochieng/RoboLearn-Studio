# Testing and troubleshooting

Run the PowerShell commands in the README. The backend tests cover account lifecycle, enrolment, progress, assessment gating, certificates, permissions, CSV limits and measured training. Vitest covers QuickJS output and deadlines, real AVR pin changes, and calculator behaviour. Playwright verifies the built site in Chromium.

For environments with an existing Chromium executable, set `ROBO_TEST_CHROMIUM` to its full path and run `npm run e2e` in frontend. Set `ROBO_TEST_PYTHON` if the backend dependencies are installed into a Python environment outside PATH. Run `npm run build` first.

- **API startup fails.** Check port 8000, Python 3.12, and the working directory. The expected health URL is `http://127.0.0.1:8000/api/health`.
- **Install fails.** Verify `py -3.12 --version` and `node --version`. The first installation needs npm and Python package access.
- **Offline mode cannot find a lesson.** Open the built application on loopback and save the course pack while the local API is running.
- **Training rejects CSV.** Use unique headers, numeric values, the exact target column name, and at least 12 usable rows. Classification needs enough examples in each class for a stratified split.
- **Certificate is missing.** Verify every lesson in the course has a passing attempt. Only the certificate owner can download the PDF.
- **Ollama returns unavailable.** Check `ollama list`, the running local server and the model name set before starting FastAPI.
- **WebGL is unavailable.** Enable hardware acceleration or use the STL export and Webots project without the web view.

To exercise compiled Uno firmware, compile the Blink sketch, set `ROBO_UNO_TEST_HEX` to the absolute path of `Blink.ino.hex`, and run the frontend tests. The optional test asserts both pin transitions and received serial data.

Use `.\scripts\Webots.ps1 -Batch` for a bounded controller run that prints two JSON measurements and exits after the controller completes. The same world also runs interactively.
