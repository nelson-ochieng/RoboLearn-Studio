# Interactive electronics workbench

Open **Electronics Laboratory → Open breadboard workbench**. Load a practical or choose **Blank circuit** to assemble your own. Drag a component from the library, or click its name to add it. Drag its body to move it. Select two terminals in **Wire** mode. A jumper can go from a component lead to any breadboard hole or compatible component terminal. Click a jumper to recolour it, reconnect it or delete it. Use **Test continuity** to check whether two terminals share a conductive net. Drag empty space to pan. Use the zoom slider to reach small holes. Save locally or export and import the complete circuit as JSON.

The half board has 400 holes and continuous rails. The full board has 830 holes and split rails. Each A–E or F–J group of five holes shares a terminal strip. The centre channel is isolated. The full board models a gap between power-rail holes 25 and 26. Physical breadboard layouts vary. Verify any physical board with a continuity meter before relying on the labels. Component graphics and dimensions on screen are schematic.

## Simulated behaviour

| Component or signal | Model |
| --- | --- |
| Uno and classic Nano | AVR8js runs ATmega328P firmware. Digital D0–D13, ADC A0–A5, UART and timer-based PWM are modelled. Nano A6 and A7 are exposed as labelled pins for wiring only. |
| Supplies, wires and strips | Ideal 3.3 V, 5 V and 6 V sources plus ground. Connected nets carry one voltage. Conflicting supply voltages, fixed overvoltage and opposing GPIO output values generate faults. |
| Switch and potentiometer | Closed switch contacts join two nets. The pot wiper produces a linear fraction of the two endpoint voltages. Source impedance and floating analog voltages are simplified. |
| LED and resistor | Isolated LED branch with up to one series resistor on each side. Forward drop is fixed at 2 V. Estimated current uses Ohm's law and ignores GPIO voltage sag and resistor tolerances. No diode transient or general resistor-network solver is implied. |
| HC-SR04, TMP36, PIR, IR | HC-SR04 responds to the actual trigger edge and injects a timed echo. TMP36 injects its temperature-dependent voltage. PIR and active-high reflective IR drive digital input voltages. Controls set ideal conditions and do not model noise, beam patterns or room geometry. |
| L298N and DC motor | Direction comes from real IN1/IN2 outputs and the reported command is measured from ENA duty. Shared ground and supplies must be wired. This model has no RPM, torque, braking, losses or mechanical dynamics. |
| Hobby servo | Reads pulse width and reports the requested angle. Actual travel, torque and current are outside the model. |
| HD44780 LCD | Decodes the actual enable and data pulses. Supports a subset of write-only 4-bit commands and a 16×2 DDRAM display. Contrast and backlight are outside the model. |

Mega, ESP32, Pico, arbitrary analogue circuits, capacitors, buzzers, RGB packages, humidity sensors, steppers, OLED, relays and additional component models remain open. Robot practicals test the controller and motor commands on the workbench. The course's robotics simulator remains the place to explore chassis motion.

## Arduino compilation

Practical cards show a circuit, wiring, expected output, common troubleshooting and an assessment question. Guided firmware ships as Intel HEX built with Arduino CLI 1.6.0 and Arduino AVR core 1.8.8. Source sketches are in `labs/arduino`. Arduino AVR core upstream source and licence details are in [Licences](LICENCES.md).

For an edited sketch, download it from the circuit, open it in Arduino IDE or save it in a matching sketch folder and compile it with Arduino CLI. Import or paste the non-bootloader HEX file in the workbench. Selecting a practical runs the bundled HEX. Changes in the sketch textbox take effect after a new HEX is compiled and loaded. The web app never executes a native compiler.

```powershell
arduino-cli compile --fqbn arduino:avr:uno --output-dir .\storage\workbench .\Workbench
```

## Future analogue integration

[ngspice](https://ngspice.sourceforge.io/docs.html) supports DC operating-point and transient simulation, and [libngspice](https://ngspice.sourceforge.io/shared.html) exposes a shared-library interface. A future adapter can translate the terminal graph to SPICE nodes, apply measured component models, and exchange voltages and timed edges with AVR8js. That work needs a coupling strategy for asynchronous firmware edges and SPICE timesteps, especially for PWM, nonlinear loads, and circuits with stored energy. This release uses the behaviour models above and does not invoke ngspice.
