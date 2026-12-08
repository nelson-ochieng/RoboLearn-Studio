"""Original programming and AI teaching notes with attributed reading links."""

import re
from pathlib import Path

CONTENT = Path(__file__).with_name("academy")
AI_LABS = {"regression": "/training", "classification": "/training?sample=classification",
           "clustering": "/training?sample=clustering", "deep-learning": "/training?sample=neural"}
ARDUINO_LABS = ("basic", "button", "analog")


def display_code(source):
    return re.sub(r"\\[\\n]", lambda match: "\n" if match[0] == r"\n" else "\\", source).replace("#PIPE#", "|")


def build_academy_courses():
    for track, source in (("programming", "programming.txt"), ("ai", "ai.txt")):
        lines = (CONTENT / source).read_text(encoding="utf-8").splitlines()
        for header, *rows in zip(*([iter(lines)] * 4), strict=True):
            slug, title, extension, runtime, reference, url, project = header.split("|")
            lessons = []
            for index, row in enumerate(rows):
                topic, explanation, example, result, exercise, prompt, correct, *distractors = row.split("|")
                choices = distractors[:]
                answer = index % 3
                choices.insert(answer, correct)
                workbench = ARDUINO_LABS[index] if slug == "arduino" else None
                target = (f"/electronics/workbench?project={workbench}" if workbench else
                          AI_LABS.get(slug))
                lessons.append({
                    "title": topic, "body": explanation, "code": display_code(example), "practical": exercise,
                    "lab": "javascript" if slug == "javascript" else None,
                    "prompt": prompt, "choices": choices, "answer": answer,
                    "plan": {
                        "objective": f"Explain and apply {topic.lower()}.",
                        "minutes": 30, "expected": result, "path": target,
                        "steps": ["Read the note and predict the outcome before running or tracing the example.",
                                  "Run or trace the example and compare the result with the expected observation.",
                                  "Change one input or condition. Record the change, observed result, and explanation."],
                    },
                })
            lessons.append({
                "title": "Project and review", "body": project, "code": "",
                "practical": "Save your source or worksheet and record at least three tests with input, expected result and observed result.",
                "prompt": "What should your project evidence include?",
                "choices": ["Only the title", "The source or worksheet and reproducible test results", "Only the final screenshot"],
                "answer": 1, "plan": {
                    "objective": "Apply the course skills to an independent, testable project.", "minutes": 60,
                    "expected": "A working example or design worksheet with a traceable test record.",
                    "path": AI_LABS.get(slug),
                    "steps": ["Write the input, desired result and one rule the project must satisfy.",
                              "Build the smallest working version, then add one feature at a time.",
                              "Test a normal case, an edge case and a failure case; record and explain any correction."],
                },
            })
            yield {
                "slug": f"academy-{track}-{slug}", "track": track, "title": title + (" Tutorial" if track == "programming" else ""),
                "description": project, "level": 1,
                "content": {
                    "academy": {"title": title, "runtime": runtime, "extension": extension,
                                "reference": {"label": reference, "url": url}, "project": project},
                    "objectives": [lesson["plan"]["objective"] for lesson in lessons],
                    "prerequisites": ["academy-ai-foundations"] if track == "ai" and slug != "foundations" else [],
                    "lessons": lessons,
                },
            }
