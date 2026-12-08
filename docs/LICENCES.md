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

## Workbench hardware photographs

The following Wikimedia Commons photographs are bundled as resized WebP files. The photographs retain the listed licences. The breadboard image is representative and appears beside both breadboard models.

| Photo | Author | Licence |
| --- | --- | --- |
| [ArduinoUnoSMD.jpg](https://commons.wikimedia.org/wiki/File:ArduinoUnoSMD.jpg) | Clic17 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Arduino nano.jpg](https://commons.wikimedia.org/wiki/File:Arduino_nano.jpg) | MakeMagazinDE | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Electronics-White-Breadboard.jpg](https://commons.wikimedia.org/wiki/File:Electronics-White-Breadboard.jpg) | Evan-Amos | Public domain |
| [HC-SR04 module](https://commons.wikimedia.org/wiki/File:HC-SR04_ultrasonic_distance_sensor_module_pcb.jpg) | Suyash Dwivedi | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [SG90-style servo](https://commons.wikimedia.org/wiki/File:Tower_Pro_SG90_micro_servo_motor.jpg) | Suyash Dwivedi | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Red LED](https://commons.wikimedia.org/wiki/File:Red_LED..jpg) | Ashkananisi7 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Potentiometer](https://commons.wikimedia.org/wiki/File:Potentiometer_(2).JPG) | CyberXRef | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
