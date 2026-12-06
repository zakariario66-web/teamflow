import json
import math
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, ValidationError, field_validator, model_validator


TaskReference = Annotated[str, Field(min_length=1, max_length=160)]
SkillName = Annotated[str, Field(min_length=1, max_length=80)]


class PlanningInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    brief: str = Field(min_length=1, max_length=8000)

    @field_validator("brief", mode="before")
    @classmethod
    def trim_brief(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value


class TeamMemberInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: int = Field(gt=0)
    name: str = Field(min_length=1, max_length=80)
    skills: list[SkillName] = Field(default_factory=list, max_length=30)
    capacity_hrs: float = Field(ge=0, le=500)
    current_load_hrs: float = Field(ge=0, le=1000)

    @field_validator("name", mode="before")
    @classmethod
    def trim_name(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value

    @field_validator("skills", mode="before")
    @classmethod
    def trim_skills(cls, value: list[str]) -> list[str]:
        return [skill.strip() for skill in value] if isinstance(value, list) else value


class GeneratePlanRequest(PlanningInput):
    members: list[TeamMemberInput] = Field(min_length=1, max_length=50)

    @model_validator(mode="after")
    def require_unique_member_ids(self) -> "GeneratePlanRequest":
        member_ids = [member.id for member in self.members]
        if len(member_ids) != len(set(member_ids)):
            raise ValueError("Member IDs must be unique")
        return self


class GeneratedTask(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1, max_length=160)
    estimate_hrs: float = Field(gt=0, le=500)
    dependencies: list[TaskReference] = Field(default_factory=list, max_length=100)
    required_skills: list[SkillName] = Field(default_factory=list, max_length=30)

    @field_validator("title", mode="before")
    @classmethod
    def trim_title(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value

    @field_validator("dependencies", "required_skills", mode="before")
    @classmethod
    def trim_list_values(cls, value: list[str]) -> list[str]:
        return [item.strip() for item in value] if isinstance(value, list) else value


class GeneratedPlan(BaseModel):
    model_config = ConfigDict(extra="forbid")

    tasks: list[GeneratedTask] = Field(min_length=1, max_length=100)


class Assignment(BaseModel):
    member_id: int
    member_name: str
    score: float


class PlannedTask(BaseModel):
    title: str
    estimate_hrs: float
    dependencies: list[str]
    required_skills: list[str]
    assignment: Assignment | None


class PlanGenerationResult(BaseModel):
    project_id: int
    status: Literal["ready", "manual_review"]
    tasks: list[PlannedTask]
    raw_text: str | None = None
    error: str | None = None


class PlanDependencyError(ValueError):
    pass


def _extract_json_text(raw_text: str) -> str:
    stripped = raw_text.strip()
    lines = stripped.splitlines()
    if (
        len(lines) >= 3
        and lines[0].strip().lower() in {"```", "```json"}
        and lines[-1].strip() == "```"
    ):
        return "\n".join(lines[1:-1])
    return stripped


def _format_schema_error(error: ValidationError) -> str:
    first_error = error.errors(include_input=False)[0]
    location = ".".join(str(part) for part in first_error["loc"])
    return f"LLM response did not match the task-plan schema at {location}: {first_error['msg']}."


def validate_dependencies(plan: GeneratedPlan) -> None:
    title_by_key: dict[str, str] = {}
    for task in plan.tasks:
        title_key = task.title.casefold()
        if title_key in title_by_key:
            raise PlanDependencyError("Task titles must be unique.")
        title_by_key[title_key] = task.title

    dependency_graph: dict[str, list[str]] = {}
    for task in plan.tasks:
        task_key = task.title.casefold()
        dependency_graph[task_key] = []
        seen_dependencies: set[str] = set()
        for dependency in task.dependencies:
            dependency_key = dependency.casefold()
            if dependency_key not in title_by_key:
                raise PlanDependencyError(
                    f'Task "{task.title}" depends on unknown task "{dependency}".'
                )
            if dependency_key == task_key:
                raise PlanDependencyError(f'Task "{task.title}" cannot depend on itself.')
            if dependency_key in seen_dependencies:
                raise PlanDependencyError(
                    f'Task "{task.title}" contains a duplicate dependency.'
                )
            seen_dependencies.add(dependency_key)
            dependency_graph[task_key].append(dependency_key)

    visiting: set[str] = set()
    visited: set[str] = set()

    def visit(task_key: str) -> None:
        if task_key in visiting:
            raise PlanDependencyError("Task dependencies contain a cycle.")
        if task_key in visited:
            return
        visiting.add(task_key)
        for dependency_key in dependency_graph[task_key]:
            visit(dependency_key)
        visiting.remove(task_key)
        visited.add(task_key)

    for task_key in dependency_graph:
        visit(task_key)


def parse_generated_plan(raw_text: str) -> tuple[GeneratedPlan | None, str | None]:
    try:
        payload = json.loads(_extract_json_text(raw_text))
    except json.JSONDecodeError:
        return None, "LLM response was not valid JSON."

    try:
        plan = GeneratedPlan.model_validate(payload)
    except ValidationError as error:
        return None, _format_schema_error(error)

    try:
        validate_dependencies(plan)
    except PlanDependencyError as error:
        return None, str(error)

    return plan, None


def calculate_assignment_score(
    skill_match: float,
    free_capacity: float,
    current_load: float,
) -> float:
    inputs = {
        "skill_match": skill_match,
        "free_capacity": free_capacity,
        "current_load": current_load,
    }
    for name, value in inputs.items():
        if not math.isfinite(value) or not 0 <= value <= 1:
            raise ValueError(f"{name} must be normalized between 0 and 1")
    return skill_match * 0.5 + free_capacity * 0.4 - current_load * 0.1


def _clamp_ratio(numerator: float, denominator: float) -> float:
    if denominator <= 0:
        return 0.0
    return min(1.0, max(0.0, numerator / denominator))


def assign_tasks(
    plan: GeneratedPlan,
    members: list[TeamMemberInput],
) -> list[PlannedTask]:
    current_loads = {member.id: member.current_load_hrs for member in members}
    assigned_tasks: list[PlannedTask] = []

    for task in plan.tasks:
        required_skills = {skill.casefold() for skill in task.required_skills}
        candidates: list[tuple[float, TeamMemberInput]] = []

        for member in sorted(members, key=lambda item: item.id):
            current_load = current_loads[member.id]
            remaining_capacity = member.capacity_hrs - current_load
            if remaining_capacity < task.estimate_hrs:
                continue

            member_skills = {skill.casefold() for skill in member.skills}
            skill_match = (
                len(required_skills & member_skills) / len(required_skills)
                if required_skills
                else 0.0
            )
            free_capacity = _clamp_ratio(remaining_capacity, member.capacity_hrs)
            load_ratio = (
                _clamp_ratio(current_load, member.capacity_hrs)
                if member.capacity_hrs > 0
                else 1.0
            )
            score = calculate_assignment_score(skill_match, free_capacity, load_ratio)
            candidates.append((score, member))

        assignment = None
        if candidates:
            score, member = max(candidates, key=lambda candidate: candidate[0])
            assignment = Assignment(
                member_id=member.id,
                member_name=member.name,
                score=score,
            )
            current_loads[member.id] += task.estimate_hrs

        assigned_tasks.append(
            PlannedTask(
                title=task.title,
                estimate_hrs=task.estimate_hrs,
                dependencies=task.dependencies,
                required_skills=task.required_skills,
                assignment=assignment,
            )
        )

    return assigned_tasks
