import json
import re

from pydantic import ValidationError

from app.core.config import get_settings
from app.schemas.ai import (
    AIJobAnalysis,
    AIJobSuggestions,
    GeneratedQuestion,
    InterviewGenerationRequest,
    InterviewQuestionSet,
)
from app.services.ai_service import AIServiceError, has_llm_api_key, request_provider_json


_QUESTION_STARTERS = (
    "Walk through a project where you used {category} to solve a problem relevant to {role}.",
    "How would you investigate and resolve a difficult {category} issue in a {role} role?",
    "What trade-offs would you consider when applying {category} to a production feature?",
    "Describe how you would explain a complex {category} decision to a teammate.",
    "How do you test and validate work involving {category}?",
    "Tell me about a time you improved a system or workflow using {category}.",
    "How would you prioritize competing requirements for a {role} task involving {category}?",
    "What is one common failure mode in {category}, and how would you prevent it?",
    "How would you learn an unfamiliar {category} concept needed for a {role} assignment?",
    "How do you measure whether a solution involving {category} was successful?",
)


def generate_interview_questions(
    request: InterviewGenerationRequest,
) -> tuple[InterviewQuestionSet, str]:
    if has_llm_api_key():
        schema = InterviewQuestionSet.model_json_schema()
        system_prompt = (
            "Create original, role-relevant interview practice questions. Include concise example "
            "answers and explanations. Do not copy known interview question banks. Return JSON "
            f"matching this schema: {json.dumps(schema)}."
        )
        user_prompt = (
            f"Target role: {request.target_role}\nExperience level: {request.experience_level}\n"
            f"Category: {request.category}\nNumber of questions: {request.count}"
        )
        try:
            question_set = InterviewQuestionSet.model_validate(
                request_provider_json(system_prompt, user_prompt)
            )
        except ValidationError as exc:
            raise AIServiceError("LLM provider returned malformed interview questions.") from exc
        if len(question_set.questions) != request.count:
            raise AIServiceError("LLM provider returned an unexpected number of questions.")
        return question_set, get_settings().llm_model

    if get_settings().app_env == "production":
        raise AIServiceError("LLM_API_KEY must be configured for production generation.", 503)

    questions = [
        GeneratedQuestion(
            question=starter.format(category=request.category, role=request.target_role),
            suggested_answer=(
                "A strong response should explain the context, your specific actions, the decisions "
                "you made, and the verifiable outcome. Use an example from your own experience."
            ),
            explanation=(
                f"This question assesses practical {request.category} knowledge and communication "
                f"at the {request.experience_level} level."
            ),
        )
        for starter in _QUESTION_STARTERS[: request.count]
    ]
    return InterviewQuestionSet(questions=questions), "development_mock"


def extract_verified_requirements(job_description: str) -> list[str]:
    requirement_terms = re.compile(
        r"\b(required|requirement|must|experience|proficient|proficiency|knowledge|"
        r"familiarity|ability|qualification|degree|preferred|skills?|responsibilities)\b",
        re.IGNORECASE,
    )
    requirements: list[str] = []
    seen: set[str] = set()
    for raw_line in job_description.splitlines():
        line = re.sub(r"^\s*(?:[-*•]|\d+[.)])\s*", "", raw_line).strip()
        if line and requirement_terms.search(line):
            normalized = line.casefold()
            if normalized not in seen:
                requirements.append(line[:1000])
                seen.add(normalized)
    if requirements:
        return requirements[:50]
    return [
        sentence.strip()[:1000]
        for sentence in re.split(r"(?<=[.!?])\s+", job_description)
        if sentence.strip()
    ][:50]


def analyze_job_description(
    job_description: str,
    resume_text: str | None,
) -> tuple[AIJobAnalysis, str]:
    verified_requirements = extract_verified_requirements(job_description)
    if has_llm_api_key():
        schema = AIJobSuggestions.model_json_schema()
        system_prompt = (
            "Suggest potential resume-to-job skill gaps. These are AI suggestions, not verified "
            "requirements. Do not add to or rewrite the supplied verified requirement excerpts. "
            f"Return JSON matching this schema: {json.dumps(schema)}."
        )
        user_prompt = (
            f"Verified excerpts copied from the job description:\n"
            f"{json.dumps(verified_requirements)}\n\n"
            f"Resume evidence, if supplied:\n{resume_text or 'No resume supplied.'}"
        )
        try:
            suggestions = AIJobSuggestions.model_validate(
                request_provider_json(system_prompt, user_prompt)
            )
        except ValidationError as exc:
            raise AIServiceError("LLM provider returned malformed job-analysis suggestions.") from exc
        provider = get_settings().llm_model
    elif get_settings().app_env == "production":
        raise AIServiceError("LLM_API_KEY must be configured for production analysis.", 503)
    else:
        if resume_text:
            text = resume_text.casefold()
            potential_gaps = [
                f"Potential gap to review: {requirement} (not detected by basic text matching)."
                for requirement in verified_requirements
                if not any(
                    word.casefold() in text
                    for word in re.findall(r"\b[A-Za-z][A-Za-z0-9+#.-]{3,}\b", requirement)
                    if word.casefold() not in {"required", "experience", "knowledge", "ability"}
                )
            ]
        else:
            potential_gaps = [
                f"Add a specific resume example demonstrating: {requirement}"
                for requirement in verified_requirements[:10]
            ]
        suggestions = AIJobSuggestions(skill_gap_suggestions=potential_gaps[:30])
        provider = "development_mock"

    return (
        AIJobAnalysis(
            verified_requirements=verified_requirements,
            ai_skill_gap_suggestions=suggestions.skill_gap_suggestions,
            provider=provider,
        ),
        provider,
    )
