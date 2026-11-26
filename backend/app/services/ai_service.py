import json
import logging
import re
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from pydantic import ValidationError

from app.core.config import get_settings
from app.schemas.ai import ResumeAnalysis


logger = logging.getLogger(__name__)
AI_DISCLAIMER = (
    "AI feedback is advisory, may be incomplete or inaccurate, and is not a hiring guarantee. "
    "Review suggestions against your experience and the original job requirements."
)
_SKILL_TERMS = (
    "Python",
    "JavaScript",
    "TypeScript",
    "React",
    "FastAPI",
    "SQL",
    "PostgreSQL",
    "Docker",
    "AWS",
    "Git",
    "REST APIs",
    "Machine Learning",
    "Communication",
    "Leadership",
)


class AIServiceError(Exception):
    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.status_code = status_code


def _development_analysis(resume_text: str, target_role: str) -> ResumeAnalysis:
    lowered_text = resume_text.casefold()
    detected = [skill for skill in _SKILL_TERMS if skill.casefold() in lowered_text]
    lines = [line.strip(" •-\t") for line in resume_text.splitlines() if line.strip()]
    experience = [
        line
        for line in lines
        if re.search(r"\b(develop|built|led|managed|designed|implemented|years?)\b", line, re.I)
    ][:8]
    education = next(
        (
            line
            for line in lines
            if re.search(r"\b(university|college|bachelor|master|degree|education)\b", line, re.I)
        ),
        "No education details were detected in the extracted resume text.",
    )
    expected_by_role = {
        "software": ["automated testing", "system design", "cloud deployment"],
        "data": ["data modeling", "statistics", "data visualization"],
        "product": ["product analytics", "roadmapping", "stakeholder communication"],
    }
    role_key = next(
        (key for key in expected_by_role if key in target_role.casefold()),
        "software",
    )
    missing = [
        area
        for area in expected_by_role[role_key]
        if area.casefold() not in lowered_text
    ]
    return ResumeAnalysis(
        extracted_skills=detected,
        technical_skills=[skill for skill in detected if skill.casefold() not in {"communication", "leadership"}],
        relevant_experience=experience or ["No clearly worded experience statements were detected."],
        education_summary=education,
        missing_skills=missing,
        improvement_suggestions=[
            f"Compare each {target_role} requirement with a specific example from your own work.",
            "Add measurable outcomes where you can verify the numbers.",
            "Keep role, dates, and achievement formatting consistent.",
        ],
        formatting_feedback=[
            "Review that headings, dates, and bullet styles are consistent.",
            "This development-only analysis does not visually inspect the PDF layout.",
        ],
        suggested_learning_areas=missing,
    )


def has_llm_api_key() -> bool:
    settings = get_settings()
    api_key = settings.llm_api_key.get_secret_value() if settings.llm_api_key else ""
    return bool(api_key)


def request_provider_json(system_prompt: str, user_prompt: str) -> dict:
    settings = get_settings()
    api_key = settings.llm_api_key.get_secret_value() if settings.llm_api_key else ""
    if not api_key:
        raise AIServiceError(
            "LLM_API_KEY is not configured for provider analysis.",
            status_code=503,
        )

    request_body = {
        "model": settings.llm_model,
        "temperature": 0.2,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }
    request = Request(
        settings.llm_base_url,
        data=json.dumps(request_body).encode("utf-8"),
        method="POST",
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
    )
    try:
        with urlopen(request, timeout=60) as response:
            response_body = json.loads(response.read())
    except HTTPError as exc:
        logger.warning("LLM provider request failed with status %s", exc.code)
        raise AIServiceError(f"LLM provider returned HTTP {exc.code}.") from exc
    except URLError as exc:
        logger.warning("LLM provider is unavailable: %s", exc.reason)
        raise AIServiceError("LLM provider is unavailable.") from exc
    except (json.JSONDecodeError, UnicodeDecodeError) as exc:
        raise AIServiceError("LLM provider returned an invalid response.") from exc

    try:
        raw_content = response_body["choices"][0]["message"]["content"]
        if not isinstance(raw_content, str):
            raise TypeError("LLM content must be JSON text.")
        parsed_content = json.loads(raw_content)
        if not isinstance(parsed_content, dict):
            raise TypeError("LLM content must be a JSON object.")
        return parsed_content
    except (KeyError, IndexError, TypeError, ValidationError, ValueError) as exc:
        raise AIServiceError("LLM provider returned malformed structured output.") from exc


def _request_provider_analysis(resume_text: str, target_role: str) -> ResumeAnalysis:
    schema = ResumeAnalysis.model_json_schema()
    system_prompt = (
        "Analyze the supplied resume text for the target role. Return only JSON matching "
        f"this schema: {json.dumps(schema)}. Do not invent personal facts; label uncertainty."
    )
    user_prompt = f"Target role: {target_role}\n\nResume text:\n{resume_text}"
    try:
        return ResumeAnalysis.model_validate(
            request_provider_json(system_prompt, user_prompt)
        )
    except ValidationError as exc:
        raise AIServiceError("LLM provider returned malformed structured analysis.") from exc


def analyze_resume(resume_text: str, target_role: str) -> tuple[ResumeAnalysis, str]:
    settings = get_settings()
    if settings.llm_api_key and settings.llm_api_key.get_secret_value():
        return _request_provider_analysis(resume_text, target_role), settings.llm_model
    if settings.app_env == "production":
        raise AIServiceError(
            "LLM_API_KEY must be configured before production resume analysis.",
            status_code=503,
        )
    return _development_analysis(resume_text, target_role), "development_mock"
