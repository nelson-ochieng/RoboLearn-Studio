# Programming and AI academies

The catalogue groups courses by subject, with search and separate Tutorial, Examples, Exercises, and Reference sections. The layout and instructional content are RoboLearn Studio's. The course catalogue and each course's references link to public learning resources and documentation.

## What is included

- All 22 languages and web technologies listed in the editor. Each course has three foundation lessons and an independent project.
- Eleven AI courses covering foundations, data preparation, regression, classification, clustering, neural networks, vision, generative AI, reinforcement learning, natural language processing, and deployment.
- Each lesson includes a goal, suggested time, original notes, a worked example or observation, an exercise, and a graded checkpoint.
- Browser JavaScript examples run in the existing isolated QuickJS worker. Arduino lessons link to the AVR breadboard projects. Four tabular ML courses link to the AI Training Studio. Synthetic practice datasets are supplied for numeric prediction, binary classification, clustering, and the neural-network exercise.
- Other code examples can be downloaded and used with the labelled local or external toolchain. The app does not run them on the API server. Advanced AI courses specify when a separate environment or a written exercise is expected.

## How to study

Open Programming Academy or AI Academy. Pick a course, read the tutorial and predict the example result before trying it. The Examples section collects all examples. Exercises gives an overview of tasks and returns you to the relevant checkpoint. Reference links to the external documentation. Enrol to save progress and submit checks. Finish the course project locally and keep a separate evidence log.

The local notes and examples are original. The linked materials belong to their respective publishers. The courses are guided foundations. External reference materials can be used for further study.

## Updating course content

The seed loader reads four-line course groups in `backend/robo/academy`. Each starts with a course record followed by three lesson records. The loader adds the project plan and sets the runtime, reference, grading options, and supported lab links. Submit changes to content together with runnable examples or clearly labelled conceptual exercises.
