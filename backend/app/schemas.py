from datetime import date
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


TaskStatus = Literal["To Do", "In Progress", "Done"]
TaskPriority = Literal["Low", "Medium", "High"]


class TaskInput(BaseModel):
    model_config = ConfigDict(extra="forbid")


def _trim_text(value: str) -> str:
    return value.strip()


def _normalize_due_date(value: Any) -> Any:
    return None if value == "" else value


class TaskCreate(TaskInput):
    title: str = Field(min_length=1, max_length=120)
    description: str = Field(default="", max_length=1000)
    assignedTo: str = Field(min_length=1, max_length=80)
    status: TaskStatus = "To Do"
    priority: TaskPriority = "Medium"
    dueDate: date | None = None

    @field_validator("title", "assignedTo", mode="before")
    @classmethod
    def trim_required_text(cls, value: str) -> str:
        return _trim_text(value) if isinstance(value, str) else value

    @field_validator("description", mode="before")
    @classmethod
    def trim_description(cls, value: str) -> str:
        return _trim_text(value) if isinstance(value, str) else value

    @field_validator("dueDate", mode="before")
    @classmethod
    def normalize_empty_due_date(cls, value: Any) -> Any:
        return _normalize_due_date(value)


class TaskUpdate(TaskInput):
    title: str | None = Field(default=None, min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=1000)
    assignedTo: str | None = Field(default=None, min_length=1, max_length=80)
    status: TaskStatus | None = None
    priority: TaskPriority | None = None
    dueDate: date | None = None

    @field_validator("title", "assignedTo", mode="before")
    @classmethod
    def trim_required_text(cls, value: str | None) -> str | None:
        return _trim_text(value) if isinstance(value, str) else value

    @field_validator("description", mode="before")
    @classmethod
    def trim_description(cls, value: str | None) -> str | None:
        return _trim_text(value) if isinstance(value, str) else value

    @field_validator("dueDate", mode="before")
    @classmethod
    def normalize_empty_due_date(cls, value: Any) -> Any:
        return _normalize_due_date(value)

    @model_validator(mode="after")
    def reject_null_non_nullable_fields(self) -> "TaskUpdate":
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided")

        non_nullable_fields = {
            "title",
            "description",
            "assignedTo",
            "status",
            "priority",
        }
        for field_name in non_nullable_fields & self.model_fields_set:
            if getattr(self, field_name) is None:
                raise ValueError(f"{field_name} cannot be null")
        return self


class TaskRead(BaseModel):
    id: int
    title: str
    description: str
    assignedTo: str
    status: TaskStatus
    priority: TaskPriority
    dueDate: date | None
