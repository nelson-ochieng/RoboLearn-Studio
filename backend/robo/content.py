"""Original learning content distributed under the project licence."""

from .academy_courses import build_academy_courses
from .tutorials import TUTORIALS
from .robotics_curriculum import build_robotics_courses

TRACKS = [
    ("programming", "Programming Academy", "Reason about programs by tracing state.",
     "Variables and decisions",
     "Assignment stores a value under a name. A comparison such as speed > 0 produces a Boolean. A branch uses that Boolean to choose which instructions run. Trace the code with speed equal to 0 and 3 before changing it.",
     "let speed = 3;\nif (speed > 0) print('Moving');\nelse print('Stopped');",
     "Which value makes the example print Stopped?", ["3", "0", "1"], 1,
     "Change the program to print Fast when speed exceeds 5.",
     "Functions and tests",
     "A function names a reusable operation. Parameters are inputs. A return value can be stored or passed into another function. A test compares a result to the expected value for a particular input.",
     "function twice(value) { return value * 2; }\nprint(twice(4));",
     "What does twice(4) return?", ["4", "8", "16"], 1,
     "Write and test a function that converts centimetres to metres."),
    ("electronics", "Electronics Laboratory", "Connect digital signals to physical behaviour.",
     "GPIO and LEDs",
     "An output pin can drive a logic level. A digital LED circuit needs a path through the LED and a current-limiting resistor. In the virtual Uno lab, the built-in D13 LED follows the simulated pin.",
     "pinMode(13, OUTPUT);\ndigitalWrite(13, HIGH);",
     "What limits current through an external LED?", ["The jumper", "The pin number", "A series resistor"], 2,
     "Run the firmware sample and observe both states of D13.",
     "Inputs and pull-ups",
     "An input reads a voltage level. A floating input can change unpredictably. With an internal pull-up and a button wired to ground, the released state reads HIGH and pressing reads LOW.",
     "pinMode(2, INPUT_PULLUP);\nint pressed = digitalRead(2) == LOW;",
     "What level does the pressed button produce?", ["LOW", "HIGH", "Alternating levels"], 0,
     "In the AVR lab use D2 as an active-low button input."),
    ("robotics", "Robotics Laboratory", "Describe and measure mobile robot motion.",
     "Differential drive",
     "A differential-drive robot has independently driven left and right wheels. Equal wheel speeds produce straight travel. Unequal speeds cause a turn toward the slower side. Real robots can drift because of traction, uneven floors and calibration.",
     "left = 4\nright = 2",
     "Which way does the robot turn in the example?", ["Left", "Right", "Straight"], 1,
     "Compare straight motion with turning in the browser view, then run the Webots world.",
     "Feedback loops",
     "A controller can measure distance, compare it with a target and update motion. Leaving a small dead band around the target avoids constant switching from measurement noise.",
     "error = measured_distance - target_distance",
     "What closes the feedback loop?", ["The sensor measurement", "The wheel colour", "The file name"], 0,
     "Write pseudocode for stopping a robot within a distance band."),
    ("ai", "AI Academy", "Train and evaluate a small model using held-out data.",
     "Train and test datasets",
     "During training, an estimator learns patterns from labelled examples. Test data is kept separate so the evaluation measures how well the model generalises to examples it did not learn from.",
     "Hours,Score\n1,40\n2,49",
     "Which split should remain unseen during fitting?", ["Training", "Testing", "Both are used for fitting"], 1,
     "Upload the sample CSV and train a linear regression model for Score.",
     "Choosing metrics",
     "Accuracy is the fraction of correct category predictions. Mean absolute error is the average size of numeric mistakes. An accuracy of 90% may still hide poor performance on a rare class.",
     "errors = [2, 4, 6]\nmae = sum(errors) / len(errors)",
     "What is the mean absolute error in the example?", ["2", "4", "6"], 1,
     "Train two regressors with the same split and compare mean absolute error."),
    ("math", "Mathematics and Science", "Use equations to predict circuit and motion behaviour.",
     "Ohm's law",
     "For an ideal resistor, voltage equals current multiplied by resistance. Use volts, amperes, and ohms, and account for other components' voltage drops when working out the voltage across a resistor.",
     "current = 3 / 300  # amperes",
     "What current flows through 300 ohms with 3 volts across it?", ["1 mA", "10 mA", "100 mA"], 1,
     "Use the calculator to verify your answer.",
     "Wheel rotation and travel",
     "One revolution moves an ideally rolling wheel by its circumference. Multiply revolutions per second by circumference for the forward speed of a wheel that does not slip.",
     "circumference = 2 * 3.14159 * 0.04",
     "What happens to speed if wheel radius doubles at the same RPM?", ["It halves", "It stays the same", "It doubles"], 2,
     "Calculate speed for a 4 cm radius wheel spinning at 60 RPM."),
    ("engineering", "Engineering Studio", "Design a chassis using dimensions and constraints.",
     "Dimensions and clearance",
     "A drawing uses dimensions to communicate the size and placement of parts. Clearance leaves room for motion, manufacturing variation, and assembly.",
     "chassis_width_mm = 120\nwheel_clearance_mm = 8",
     "Why leave clearance near a wheel?", ["To allow movement", "To rename a part", "To replace a drawing"], 0,
     "Adjust the chassis dimensions in Engineering Studio and export its geometry.",
     "Prototyping and revision",
     "Record the dimensions, material and test conditions for each design revision. A repeatable test shows whether the change reliably improved the result.",
     "revision = 'v2: larger wheel clearance'",
     "What makes a comparison repeatable?", ["Changing all conditions", "Recording test conditions", "Removing dimensions"], 1,
     "Export two chassis designs and document one change and why you made it."),
]


def seed_courses():
    for track, title, description, *items in TRACKS:
        lessons = [
            dict(title=name, body=body, code=code, prompt=prompt, choices=choices, answer=answer, practical=practical)
            for name, body, code, prompt, choices, answer, practical in (items[:7], items[7:])
        ]
        yield dict(slug=track + "-explorer", track=track, title=title, description=description, level=1,
                   content={"objectives": [description], "prerequisites": [], "lessons": lessons})
    yield from TUTORIALS
    yield from build_robotics_courses()
    yield from build_academy_courses()
