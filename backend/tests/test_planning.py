import math

import pytest

from app.planning import (
    GeneratedPlan,
    TeamMemberInput,
    assign_tasks,
    calculate_assignment_score,
    parse_generated_plan,
)


@pytest.mark.parametrize(
    ("skill_match", "free_capacity", "current_load", "expected"),
    [
        (1.0, 1.0, 0.0, 0.9),
        (0.0, 0.5, 0.5, 0.15),
        (0.4, 0.25, 1.0, 0.2),
    ],
)
def test_calculate_assignment_score(
    skill_match,
    free_capacity,
    current_load,
    expected,
):
    assert calculate_assignment_score(
        skill_match,
        free_capacity,
        current_load,
    ) == pytest.approx(expected)


@pytest.mark.parametrize("value", [-0.01, 1.01, math.nan, math.inf])
def test_calculate_assignment_score_rejects_unnormalized_inputs(value):
    with pytest.raises(ValueError, match="normalized between 0 and 1"):
        calculate_assignment_score(value, 0.5, 0.5)


def test_assign_tasks_greedily_accounts_for_new_load_and_capacity():
    plan = GeneratedPlan.model_validate(
        {
            "tasks": [
                {
                    "title": "Build API",
                    "estimate_hrs": 4,
                    "required_skills": ["Python"],
                },
                {"title": "Write docs", "estimate_hrs": 4},
            ]
        }
    )
    members = [
        TeamMemberInput.model_validate(
            {
                "id": 1,
                "name": "Alex",
                "skills": ["python"],
                "capacity_hrs": 10,
                "current_load_hrs": 0,
            }
        ),
        TeamMemberInput.model_validate(
            {
                "id": 2,
                "name": "Sam",
                "skills": [],
                "capacity_hrs": 10,
                "current_load_hrs": 0,
            }
        ),
    ]

    assigned = assign_tasks(plan, members)

    assert [task.assignment.member_id for task in assigned] == [1, 2]
    assert assigned[0].assignment.score == pytest.approx(0.9)
    assert assigned[1].assignment.score == pytest.approx(0.4)


def test_assign_tasks_leaves_task_unassigned_when_capacity_is_insufficient():
    plan = GeneratedPlan.model_validate(
        {"tasks": [{"title": "Finish", "estimate_hrs": 2}]}
    )
    member = TeamMemberInput.model_validate(
        {
            "id": 1,
            "name": "Alex",
            "skills": [],
            "capacity_hrs": 10,
            "current_load_hrs": 9,
        }
    )

    assigned = assign_tasks(plan, [member])

    assert assigned[0].assignment is None


def test_parse_generated_plan_returns_error_for_malformed_json():
    plan, error = parse_generated_plan("not JSON")

    assert plan is None
    assert error == "LLM response was not valid JSON."


def test_parse_generated_plan_rejects_unknown_dependencies():
    plan, error = parse_generated_plan(
        '{"tasks":[{"title":"Build API","estimate_hrs":2,'
        '"dependencies":["Missing task"]}]}'
    )

    assert plan is None
    assert error == 'Task "Build API" depends on unknown task "Missing task".'
