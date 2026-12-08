from typing import Annotated, Literal

from pydantic import BaseModel, EmailStr, Field, StringConstraints, model_validator

ShortText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Slug = Annotated[str, StringConstraints(pattern=r"^[a-z0-9][a-z0-9-]{1,79}$")]


class Credentials(BaseModel):
    email: EmailStr
    password: Annotated[str, StringConstraints(min_length=12, max_length=128)]


class Registration(Credentials):
    name: ShortText


class Profile(BaseModel):
    name: ShortText
    theme: Literal["dark", "light"]
    interest: Literal["programming", "electronics", "robotics", "ai", "math", "engineering"]


class Lesson(BaseModel):
    title: ShortText
    body: Annotated[str, StringConstraints(min_length=20, max_length=20000)]
    code: Annotated[str, StringConstraints(max_length=10000)] = ""
    practical: ShortText
    prompt: ShortText
    choices: Annotated[list[ShortText], Field(min_length=2, max_length=8)]
    answer: int = Field(ge=0, le=7)

    @model_validator(mode="after")
    def check_answer(self):
        if self.answer >= len(self.choices):
            raise ValueError("Answer must match an option")
        return self


class AuthorCourse(BaseModel):
    slug: Slug
    title: ShortText
    description: ShortText
    track: Literal["programming", "electronics", "robotics", "ai", "math", "engineering"]
    level: int = Field(ge=1, le=6)
    objectives: Annotated[list[ShortText], Field(min_length=1, max_length=12)]
    prerequisites: Annotated[list[Slug], Field(max_length=12)] = []
    lessons: Annotated[list[Lesson], Field(min_length=1, max_length=30)]


class Answer(BaseModel):
    option: int = Field(ge=0, le=7)


class ProjectInput(BaseModel):
    title: ShortText
    language: ShortText
    files: Annotated[dict[str, str], Field(min_length=1, max_length=20)]
    repository: Annotated[str, StringConstraints(max_length=500)] = ""

    @model_validator(mode="after")
    def check_files(self):
        import re

        if sum(map(len, self.files.values())) > 100_000:
            raise ValueError("Project exceeds 100,000 characters")
        if any(not re.fullmatch(r"[\w-]+(?:[.][\w-]+)*", name, re.ASCII) or len(name) > 80 for name in self.files):
            raise ValueError("Use short filenames without directory paths")
        if self.repository and not re.fullmatch(r"https://github\.com/[\w.-]+/[\w.-]+/?", self.repository, re.ASCII):
            raise ValueError("Enter a GitHub repository URL")
        return self


class TrainRequest(BaseModel):
    csv: Annotated[str, StringConstraints(min_length=5, max_length=400_000)]
    target: Annotated[str, StringConstraints(max_length=100)] = ""
    algorithm: Literal["linear", "logistic", "tree", "forest", "kmeans", "mlp"]
    test_size: float = Field(default=0.25, ge=0.15, le=0.5)
    complexity: int = Field(default=3, ge=2, le=12)
    drop_missing: bool = False


class TutorRequest(BaseModel):
    question: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4000)]
    course: Slug | None = None


class PredictionRequest(BaseModel):
    values: Annotated[list[Annotated[float, Field(ge=-1e9, le=1e9)]], Field(min_length=1, max_length=32)]
