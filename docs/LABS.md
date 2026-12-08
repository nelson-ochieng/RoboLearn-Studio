# Hardware lab setup

## Virtual Arduino Uno

The lab loads Intel HEX for the ATmega328P. The supplied tiny firmware sets D13 high. Load it and press **Step**, then switch the LED to D12 or disconnect its ground and compare. The app executes AVR8js instructions and reads the pin state. The virtual input on D2 is active low. The serial monitor displays bytes sent from the emulated UART. The model represents digital pin behaviour and has a single configurable LED connection. Its timing is approximate in wall-clock seconds.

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

Use the port returned by board detection. Close the monitor before uploading. For simulation, paste `storage/arduino/arduino-avr-uno/Blink.ino.hex` into the Electronics Laboratory, then run it. On a physical Uno, the onboard LED uses D13. An optional button connects D2 to GND and uses the internal pull-up. Only an Uno HEX should be loaded into the virtual lab. Use the Arduino CLI FQBN and vendor core for other hardware. Mega and Nano use the AVR core. ESP32 and Pico require their board indexes and matching cores. Some Nano boards require an alternate bootloader configuration.

For [PlatformIO Core](https://docs.platformio.org/en/latest/core/installation/index.html), run `pio run -d labs/arduino/Blink`. Upload with `pio run -d labs/arduino/Blink -t upload --upload-port COM3`. Board cores may download toolchains during the initial build.

## Webots

Install [Webots](https://cyberbotics.com/). Run the script or open `labs/webots/worlds/drive.wbt`. The differential-drive robot turns after 50 steps. Its Python controller reads both wheel encoders and writes JSON measurements to the Webots console. If the controller does not start, check the Webots Python command preference and console errors. Simulator dependencies and assets may need internet on first setup.

## Local AI

The tabular trainers use CPU-only Scikit-learn. For a low-memory computer, start with the included 24-row CSV and run one experiment at a time. Optional Ollama runs independently and can use a small local model on CPU. This application does not install model weights.
