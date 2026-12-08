# Hardware lab setup

## Virtual Arduino Uno

The lab loads Intel HEX for the ATmega328P. The supplied tiny firmware sets D13 high. Load it and press **Step**, then switch the LED to D12 or disconnect its ground and compare. The app executes AVR8js instructions and reads the pin state. The virtual input on D2 is active low. The serial monitor displays bytes sent from the emulated UART. The model represents digital pin behaviour and has a single configurable LED connection. Its timing is approximate in wall-clock seconds.

### Guided wiring projects

| Project | Signal wiring used by the sketch | What to observe |
| --- | --- | --- |
| Button-controlled lamp | Button between D2 and GND. LED through a series resistor from D13 to GND. | Hold and release the button. Check the serial messages and move the button wire to D3 to test a wiring mismatch. |
| Potentiometer threshold alarm | Potentiometer ends to 5V and GND, wiper to A0. LED on D13. | Half scale reads about 512 and switches the LED on. Moving the wiper to A1 leaves the sketch reading A0. |
| Ultrasonic distance alarm | HC-SR04 TRIG to D7, ECHO to D6, VCC to 5V and GND to GND. LED on D13. | Move the virtual target. Firmware times the echo pulse, prints distance and lights the LED below 20 cm. Disconnect ECHO and look for the timeout. |

The simulator models the Uno and classic Arduino Nano with their shared 16 MHz ATmega328P. Connections model digital logic, potentiometer voltage and HC-SR04 pulse timing with ideal signals. A disconnected analogue channel defaults to zero in the lab. Bench circuits can float, pick up noise or need calibration. The ultrasonic model uses one target and does not model beam shape or reflections. ESP32, Pico, Nano Every and other boards have different hardware and are outside the browser lab.

Edit the Arduino sketch draft in the lab and download it to compile locally. The lab consumes the compiled firmware. Downloading a new draft from the browser does not replace the firmware already loaded.

## Arduino CLI

Install [Arduino CLI](https://docs.arduino.cc/arduino-cli/installation/) and the AVR board core. Then run:

```powershell
arduino-cli core update-index
arduino-cli core install arduino:avr
.\scripts\Arduino.ps1 -Action Compile
arduino-cli board list
.\scripts\Arduino.ps1 -Action Upload -Port COM3
.\scripts\Arduino.ps1 -Action Monitor -Port COM3
```

Use the port returned by board detection. Close the monitor before uploading. Add `-Project ButtonLamp`, `-Project AnalogAlarm` or `-Project DistanceAlarm` to compile or upload a guided project. These builds go into the corresponding project subfolder. For simulation, paste `storage/arduino/arduino-avr-uno/Blink.ino.hex` into the Electronics Laboratory, then run it. On a physical Uno, the onboard LED uses D13. An optional button connects D2 to GND and uses the internal pull-up. Only an Uno HEX should be loaded into the virtual lab. Use the Arduino CLI FQBN and vendor core for other hardware. Mega and Nano use the AVR core. ESP32 and Pico require their board indexes and matching cores. Some Nano boards require an alternate bootloader configuration.

For [PlatformIO Core](https://docs.platformio.org/en/latest/core/installation/index.html), run `pio run -d labs/arduino/Blink`. Upload with `pio run -d labs/arduino/Blink -t upload --upload-port COM3`. Board cores may download toolchains during the initial build.

## Webots

Install [Webots](https://cyberbotics.com/). Run the script or open `labs/webots/worlds/drive.wbt`. The differential-drive robot turns after 50 steps. Its Python controller reads both wheel encoders and writes JSON measurements to the Webots console. If the controller does not start, check the Webots Python command preference and console errors. Simulator dependencies and assets may need internet on first setup.

## Local AI

The tabular trainers use CPU-only Scikit-learn. For a low-memory computer, start with the included 24-row CSV and run one experiment at a time. Optional Ollama runs independently and can use a small local model on CPU. This application does not install model weights.


## Interactive obstacle-avoiding robot car workshop

Open **Robotics laboratory** in RoboLearn Studio. The guided workshop teaches a two-wheel differential-drive car using:

- Arduino Uno
- L298N dual H-bridge motor driver
- Two DC geared motors and wheels
- HC-SR04 ultrasonic distance sensor
- Separate 6–9V motor battery pack
- Jumper wires and a chassis

### Guided pin map

| Function | Arduino Uno | L298N / sensor |
| --- | --- | --- |
| Left motor PWM | D5 (PWM) | ENA |
| Left motor direction | D8, D9 | IN1, IN2 |
| Right motor PWM | D6 (PWM) | ENB |
| Right motor direction | D10, D11 | IN3, IN4 |
| Ultrasonic trigger | D7 | TRIG |
| Ultrasonic echo | D4 | ECHO |
| Sensor supply | 5V | HC-SR04 VCC |
| Sensor ground | GND | HC-SR04 GND |
| Motor supply positive | External 6–9V battery + | L298N +12V / VS |
| Common ground | Arduino GND and battery − | L298N GND |

Connect the left motor to OUT1/OUT2 and the right motor to OUT3/OUT4. If a wheel spins in the opposite direction from the expected direction, disconnect power and swap that motor's two output leads.

The workshop checks 17 labelled wire connections. Learners select a destination pin and attach each wire. Green lines represent correct connections; red lines represent incorrect connections. All connections must be correct before the learning simulator is enabled.

### Power and safety notes

- Disconnect all power before changing wiring.
- Never connect a DC motor directly to an Arduino GPIO pin.
- Use a motor battery suitable for the motors and driver board.
- Arduino GND, L298N GND and battery negative must share a common reference.
- L298N modules vary. Check the exact module's regulator jumper and logic-supply arrangement. Do not connect the Arduino 5V rail to the driver's 5V terminal while the module's onboard regulator is driving that rail.
- Remove ENA and ENB jumpers when using D5/D6 for PWM speed control, if the module uses those jumpers.
- Keep the wheels raised for the first physical test. Secure the battery and chassis before running the robot on the floor.
- Check motor stall current and driver thermal limits; an L298N is not suitable for every motor.

### Code and simulation scope

The included Arduino sketch is a downloadable starter program. The in-browser sketch checker verifies that key motor-control and ultrasonic-obstacle code patterns are present; it is not an Arduino compiler. Compile the downloaded `.ino` file with Arduino CLI or Arduino IDE before flashing a physical Uno.

The browser track is an instructional differential-drive learning model. It demonstrates forward movement and the obstacle-stop rule using the learner's wiring completion and sketch checks. It does not execute the sketch or emulate electrical current, motor torque, battery behaviour, encoder feedback or physical collisions. Use the separate Webots project for physics-based robotics simulation and controller execution.
