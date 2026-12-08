# Robotics & Coding curriculum

Open **Robotics laboratory** in RoboLearn Studio to see the programme. The December 2026 learner-supplied curriculum defines six levels, 30 modules and 172 core topics. RoboLearn presents each module as a course with an additional guided practical and graded checkpoint. Topics can be previewed and downloaded before enrolment. Once enrolled, the learner records their reading progress and answers the module checkpoint before enrolling in the next module.

## Learner workflow

1. Open a topic and read the explanation. Restate it in your own words and make a prediction.
2. Use **Module practical and checkpoint** to see the materials, ordered instructions, expected observations and troubleshooting.
3. Follow the lab link where available. For AVR projects, compare the source sketch and explanation with the firmware's observable signals. Arduino sketch changes require external compilation and importing the revised HEX.
4. Record the conditions, predicted result, observed result and any correction in Settings → Offline notes.
5. Return to the module, record all topics studied and answer the module checkpoint.

The project catalogue lists the curriculum's 25 project briefs. It labels whether a project has a linked AVR workbench example or requires a separate device or software environment. The parallel LCD example is an adaptation of the physical I2C project. The PDF ultrasonic wiring example uses ECHO D4 while the linked distance workbench sketch uses ECHO D6. Match each sketch to its own pin map. The obstacle robot sketch uses another pin map and is documented in its module.

## Evidence and completion

The AVR workbench runs firmware with simulated electronics and sensor inputs. The drive lab is a separate kinematic visualisation. Independent design exercises and external projects use the outlined materials or a verified external installation. The module certificate confirms the online study sequence and module checkpoint. Physical build, instructor assessment and full professional certification require separate project evidence, including a wiring record and repeatable test results.

For content maintenance, the module order and topic names are in `backend/robo/curriculum/outline.json`. Explanations are grouped in the same order in `explanations.txt`, and each module's practical is a row in `practicals.txt`. The server validates matching content counts when assembling the courses.

## Capstone choices

| Capstone | Build and demonstrate | Evidence |
| --- | --- | --- |
| Autonomous mobile robot | Show obstacle handling, a defined route and a safe response to missing sensor data. | Circuit, firmware, test table and a supervised demonstration. |
| Intelligent robotic arm | Show a repeatable pick-and-place task on a light object using documented safe joint limits. | Mechanical drawing, pin map, source, target coordinates and five trial results. |
| Smart agriculture system | Calibrate a soil sensor on known dry and wet samples, then test a supervised low-voltage watering system. | Calibration data, power and wiring diagram, decision rules and field observations. |
| Autonomous delivery robot | Define a simulated map, start and destination. Document a route, an obstacle response and a failed route case. | World file, controller source, map, route logs and limitations. |
| AI vision robot | Evaluate labelled images before enabling any motion. Test a safe response to uncertain or missing detections. | Dataset provenance, evaluation cases, model settings and a controlled demonstration. |

For instructor assessment, the curriculum suggests 15% theory, 20% programming, 20% circuit construction, 15% simulation, 20% practical projects and 10% final examination. Use independently reviewed evidence for those categories.
