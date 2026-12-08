"""Seed the robotics programme supplied in the December 2026 curriculum."""
import json
from pathlib import Path

DATA = Path(__file__).with_name("curriculum")
SKETCHES = Path(__file__).resolve().parents[2] / "labs" / "arduino"
LEVEL_TITLES = ("Foundations", "Arduino and coding", "Sensors and electronics",
                "Robot construction", "Advanced systems", "Professional robotics")
LEVEL_ENDS = (4, 10, 16, 21, 26, 30)
PROGRAMME = "robotics-curriculum"
SLUG_PREFIX = "robotics-module-"

# Entries identify the executable example used by each linked workbench project.
# The LED starter's bundled HEX implements a steady output, unlike Blink.
PROJECTS = {
    "basic": (None, ["pinMode configures D13 as an output once.", "digitalWrite sets the level. The loop maintains HIGH, so the properly wired LED remains on."]),
    "traffic": ("TrafficLights", ["The lamps array holds the output pins in playback order.", "setup sets each pin to OUTPUT. The for loop turns one lamp on, prints its pin number, waits, then switches it off."]),
    "analog": ("AnalogAlarm", ["analogRead(A0) gets the count from the potentiometer wiper.", "The comparison with 512 sets a digital output. Serial prints the sampled count so you can verify the transition."]),
    "distance": ("DistanceAlarm", ["The output pulse on D7 asks the sensor to start a measurement.", "pulseIn reads D6 with a timeout. Zero is handled separately. Distance uses the measured travel time, multiplied by sound speed and divided by two."]),
    "servo": ("ServoBarrier", ["A pull-up input on D2 is LOW when the button is held.", "The sketch sends either a 1000 or 2000 microsecond pulse on D9, then pauses before repeating."]),
    "motor": ("MotorDrive", ["The switch on D2 determines which direction signal is HIGH.", "analogWrite keeps D5 near 50 percent duty. The two driver inputs change direction while the duty command remains the same."]),
    "button": ("ButtonLamp", ["INPUT_PULLUP makes the released switch read HIGH.", "The expression digitalRead(buttonPin) == LOW detects a press. The sketch lights D13 and prints the resulting state."]),
    "obstacle": ("ObstacleRobot", ["The program measures the ECHO pulse before driving the motors.", "No pulse sets both PWM commands to zero. A near valid echo sets the left command to zero while the right motor receives a drive command."]),
    "line": ("LineFollower", ["Two separate digital reads produce the four possible sensor combinations.", "The ternary expressions choose the PWM command for each motor. Compare these expressions with your truth table."]),
}


def build_robotics_courses():
    modules = json.loads((DATA / "outline.json").read_text(encoding="utf-8"))
    explanations = (DATA / "explanations.txt").read_text(encoding="utf-8").strip().split("\n\n")
    practicals = (DATA / "practicals.txt").read_text(encoding="utf-8").splitlines()
    for module, notes, practical in zip(modules, explanations, practicals, strict=True):
        number = module["number"]
        level = next(index for index, end in enumerate(LEVEL_ENDS, start=1) if number <= end)
        project, title, materials, step1, step2, step3, expected, troubleshoot, question, *answers = practical.split("|")
        code = ""
        walkthrough = []
        if project in PROJECTS:
            sketch, walkthrough = PROJECTS[project]
            code = ((SKETCHES / sketch / f"{sketch}.ino").read_text(encoding="utf-8") if sketch else
                    "void setup() { pinMode(13, OUTPUT); }\nvoid loop() { digitalWrite(13, HIGH); }")
        lab_mode = ("AVR firmware workbench" if project in PROJECTS else
                    "Kinematic visualisation" if project == "drive" else "Independent exercise")
        guide = dict(title=title, materials=materials, steps=[step1, step2, step3], expected=expected,
                     troubleshoot=troubleshoot, mode=lab_mode,
                     path=("/electronics/workbench?project=" + project if project in PROJECTS else
                           "/robotics#drive-lab" if project == "drive" else None),
                     walkthrough=walkthrough)
        topics = [dict(title=f"{number}.{index} {topic}", body=explanation, code="",
                       practical="Explain the topic in your own words and write one prediction you can check in the module practical.",
                       prompt="Record this topic as studied", choices=["Mark this topic as studied"], answer=0, review=True)
                  for index, (topic, explanation) in enumerate(zip(module["topics"], notes.splitlines(), strict=True), start=1)]
        answer = (number - 1) % len(answers)
        choices = answers[1:]
        choices.insert(answer, answers[0])
        topics.append(dict(title="Module practical and checkpoint", body=module["focus"], code=code,
                           practical=title, prompt=question, choices=choices, answer=answer, guide=guide))
        yield dict(slug=f"{SLUG_PREFIX}{number:02d}", track="robotics", title=f"{number:02d}. {module['title']}",
                   description=module["focus"], level=level,
                   content=dict(objectives=[module["focus"]],
                                prerequisites=[f"{SLUG_PREFIX}{number-1:02d}"] if number>1 else [],
                                programme=PROGRAMME, module=number, level_title=LEVEL_TITLES[level-1], lessons=topics))
