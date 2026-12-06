import os

from openai import OpenAI, OpenAIError


class PlanningConfigurationError(RuntimeError):
    pass


class PlanningProviderError(RuntimeError):
    pass


SYSTEM_PROMPT = """Create a concise project task plan from the user's brief.
Return one JSON object with a `tasks` array. Each task must have:
- `title`: a concise unique task title
- `estimate_hrs`: a positive numeric estimate in hours
- `dependencies`: optional array of other task titles this task depends on
- `required_skills`: optional array of skills needed for this task
Use only task titles in `dependencies`. Do not include markdown or extra fields."""


def generate_plan_text(brief: str) -> str:
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        raise PlanningConfigurationError(
            "OPENAI_API_KEY is not configured in the backend environment."
        )

    model = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip()
    if not model:
        raise PlanningConfigurationError("OPENAI_MODEL must not be empty.")

    client = OpenAI(api_key=api_key, timeout=20.0, max_retries=0)
    try:
        response = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": brief},
            ],
            response_format={"type": "json_object"},
            max_tokens=2500,
        )
    except OpenAIError as error:
        raise PlanningProviderError("The LLM provider request failed.") from error
    finally:
        client.close()

    if not response.choices:
        return ""
    message = response.choices[0].message
    return message.content or message.refusal or ""
