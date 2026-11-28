"""LLM service for generating summaries, interview questions, and agent reasoning.

Supports two providers:
- **Ollama** (local, free) — default
- **OpenAI** (cloud, API key required)

Falls back to heuristic methods if no LLM is available.
"""

import os
import re
import json
import logging
from typing import Optional

from recruiter_workflow.config import settings

logger = logging.getLogger(__name__)


# ─── Provider abstraction ────────────────────────────────────────────────────

def _call_llm(
    system_prompt: str,
    user_prompt: str,
    max_tokens: int = 500,
    temperature: float = 0.3,
    tools: Optional[list] = None,
) -> Optional[str]:
    """Call the configured LLM provider. Returns the response text or None on failure."""
    provider = settings.LLM_PROVIDER.lower()
    
    if provider == "gemini":
        return _call_gemini(system_prompt, user_prompt, max_tokens, temperature, tools)
    elif provider == "ollama":
        return _call_ollama(system_prompt, user_prompt, max_tokens, temperature, tools)
    elif provider == "openai":
        return _call_openai(system_prompt, user_prompt, max_tokens, temperature, tools)
    else:
        # Fallback to Gemini if API key is present
        if settings.GEMINI_API_KEY or os.environ.get("GEMINI_API_KEY"):
            return _call_gemini(system_prompt, user_prompt, max_tokens, temperature, tools)
        logger.warning(f"Unknown LLM provider: {provider}")
        return None


def _call_gemini(
    system_prompt: str,
    user_prompt: str,
    max_tokens: int = 1200,
    temperature: float = 0.3,
    tools: Optional[list] = None,
) -> Optional[str]:
    """Call Google Gemini API using httpx."""
    key = settings.GEMINI_API_KEY or os.environ.get("GEMINI_API_KEY")
    if not key:
        logger.warning("Gemini API key not set")
        return None

    candidate_models = ["gemini-flash-latest", "gemini-flash-lite-latest", "gemma-4-26b-a4b-it"]
    unique_models = candidate_models

    import httpx

    full_prompt = f"{system_prompt}\n\nUser request: {user_prompt}" if system_prompt else user_prompt
    payload = {
        "contents": [{"parts": [{"text": full_prompt}]}],
        "generationConfig": {
            "temperature": temperature,
            "maxOutputTokens": max_tokens,
        }
    }

    for m in unique_models:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent?key={key}"
        try:
            with httpx.Client(timeout=10.0) as client:
                res = client.post(url, json=payload)
                if res.status_code == 200:
                    data = res.json()
                    candidates = data.get("candidates", [])
                    if candidates and "content" in candidates[0]:
                        parts = candidates[0]["content"].get("parts", [])
                        if parts and "text" in parts[0]:
                            return parts[0]["text"].strip()
                elif res.status_code in (400, 404, 429, 500, 502, 503):
                    logger.warning(f"Gemini API returned status {res.status_code} for {m}, trying next model...")
                    continue
                else:
                    logger.warning(f"Gemini API returned status {res.status_code} for {m}: {res.text[:150]}")
        except Exception as e:
            logger.error(f"Gemini API call error for {m}: {e}")
            continue

    return None


def _call_ollama(
    system_prompt: str,
    user_prompt: str,
    max_tokens: int = 500,
    temperature: float = 0.3,
    tools: Optional[list] = None,
) -> Optional[str]:
    """Call Ollama local LLM."""
    try:
        import ollama
        client = ollama.Client(host=settings.OLLAMA_BASE_URL)
        
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ]
        
        kwargs = {
            "model": settings.OLLAMA_MODEL,
            "messages": messages,
            "options": {
                "temperature": temperature,
                "num_predict": max_tokens,
            },
        }
        
        if tools:
            kwargs["tools"] = tools
        
        response = client.chat(**kwargs)
        return response["message"]["content"].strip()
    except Exception as e:
        logger.error(f"Ollama call failed: {e}")
        return None


def _call_openai(
    system_prompt: str,
    user_prompt: str,
    max_tokens: int = 500,
    temperature: float = 0.3,
    tools: Optional[list] = None,
) -> Optional[str]:
    """Call OpenAI API."""
    if not settings.OPENAI_API_KEY:
        logger.warning("OpenAI API key not set")
        return None
    
    try:
        import openai
        client_kwargs = {"api_key": settings.OPENAI_API_KEY}
        if settings.OPENAI_BASE_URL:
            client_kwargs["base_url"] = settings.OPENAI_BASE_URL
        client = openai.OpenAI(**client_kwargs)
        
        response = client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            max_tokens=max_tokens,
            temperature=temperature,
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        logger.error(f"OpenAI call failed: {e}")
        return None


def call_llm_with_tools(
    system_prompt: str,
    user_prompt: str,
    tools: list[dict],
    temperature: float = 0.1,
) -> dict:
    """Call LLM with tool definitions for agentic behavior.
    
    Returns dict with 'content' and optionally 'tool_calls'.
    """
    provider = settings.LLM_PROVIDER.lower()
    
    if provider == "gemini":
        return _call_gemini_with_tools(system_prompt, user_prompt, tools, temperature)
    elif provider == "ollama":
        return _call_ollama_with_tools(system_prompt, user_prompt, tools, temperature)
    elif provider == "openai":
        return _call_openai_with_tools(system_prompt, user_prompt, tools, temperature)
    else:
        if settings.GEMINI_API_KEY or os.environ.get("GEMINI_API_KEY"):
            return _call_gemini_with_tools(system_prompt, user_prompt, tools, temperature)
        return {"content": "No LLM provider configured.", "tool_calls": []}


def _call_gemini_with_tools(
    system_prompt: str,
    user_prompt: str,
    tools: list[dict],
    temperature: float = 0.1,
) -> dict:
    """Call Gemini for agentic behavior with structured tool-calling support."""
    tools_desc = "\n".join([
        f"- `{t.get('function', t).get('name')}`: {t.get('function', t).get('description')}. Args: {json.dumps(list(t.get('function', t).get('parameters', {}).get('properties', {}).keys()))}"
        for t in tools
    ])
    
    augmented_system = (
        f"{system_prompt}\n\n"
        f"AVAILABLE TOOLS:\n{tools_desc}\n\n"
        "INSTRUCTIONS FOR TOOL EXECUTION:\n"
        "1. If a database action or tool is needed (such as creating a JD, ranking candidates, scheduling, sending emails, or searching roles), reply ONLY with a JSON block:\n"
        "```json\n"
        "{\n"
        '  "tool_call": {\n'
        '    "name": "<tool_name>",\n'
        '    "arguments": { ... }\n'
        "  }\n"
        "}\n"
        "```\n"
        "2. If answering the recruiter's question, discussing candidate fits, analyzing resume strengths/weaknesses, comparing candidates, or providing strategic advice, provide a rich, detailed, well-formatted Markdown response directly WITHOUT calling any tool."
    )
    
    resp_text = _call_gemini(augmented_system, user_prompt, max_tokens=1500, temperature=temperature)
    if not resp_text:
        return {"content": "", "tool_calls": []}
    
    # Parse potential tool call in JSON fence
    tool_pattern = re.search(r"```(?:json)?\s*(\{[\s\S]*?\"tool_call\"[\s\S]*?\})\s*```", resp_text)
    if tool_pattern:
        try:
            parsed = json.loads(tool_pattern.group(1))
            tc = parsed.get("tool_call", {})
            if tc.get("name"):
                clean_content = re.sub(r"```(?:json)?\s*\{[\s\S]*?\"tool_call\"[\s\S]*?\}\s*```", "", resp_text).strip()
                return {
                    "content": clean_content,
                    "tool_calls": [{"name": tc["name"], "arguments": tc.get("arguments", {})}]
                }
        except Exception as pe:
            logger.debug(f"Failed to parse tool call from Gemini response: {pe}")
            
    return {"content": resp_text, "tool_calls": []}


def _call_ollama_with_tools(
    system_prompt: str,
    user_prompt: str,
    tools: list[dict],
    temperature: float = 0.1,
) -> dict:
    """Call Ollama with tool-calling support."""
    try:
        import ollama
        client = ollama.Client(host=settings.OLLAMA_BASE_URL)
        
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ]
        
        response = client.chat(
            model=settings.OLLAMA_MODEL,
            messages=messages,
            tools=tools,
            options={"temperature": temperature},
        )
        
        msg = response["message"]
        result = {"content": msg.get("content", ""), "tool_calls": []}
        
        if msg.get("tool_calls"):
            for tc in msg["tool_calls"]:
                result["tool_calls"].append({
                    "name": tc["function"]["name"],
                    "arguments": tc["function"]["arguments"],
                })
        
        return result
    except Exception as e:
        logger.error(f"Ollama tool call failed: {e}")
        return {"content": f"Error: {e}", "tool_calls": []}


def _call_openai_with_tools(
    system_prompt: str,
    user_prompt: str,
    tools: list[dict],
    temperature: float = 0.1,
) -> dict:
    """Call OpenAI with tool-calling support."""
    if not settings.OPENAI_API_KEY:
        return {"content": "OpenAI API key not set.", "tool_calls": []}
    
    try:
        import openai
        client_kwargs = {"api_key": settings.OPENAI_API_KEY}
        if settings.OPENAI_BASE_URL:
            client_kwargs["base_url"] = settings.OPENAI_BASE_URL
        client = openai.OpenAI(**client_kwargs)
        
        # Convert tools to OpenAI format
        openai_tools = []
        for tool in tools:
            openai_tools.append({
                "type": "function",
                "function": tool["function"] if "function" in tool else tool,
            })
        
        response = client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            tools=openai_tools if openai_tools else None,
            temperature=temperature,
        )
        
        msg = response.choices[0].message
        result = {"content": msg.content or "", "tool_calls": []}
        
        if msg.tool_calls:
            for tc in msg.tool_calls:
                result["tool_calls"].append({
                    "name": tc.function.name,
                    "arguments": json.loads(tc.function.arguments),
                })
        
        return result
    except Exception as e:
        logger.error(f"OpenAI tool call failed: {e}")
        return {"content": f"Error: {e}", "tool_calls": []}


# ─── High-level functions ────────────────────────────────────────────────────

def generate_summary(resume_text: str, jd_text: str) -> str:
    """Generate a brief candidate summary by comparing the resume to the JD.
    
    Uses the configured LLM provider; falls back to heuristic if unavailable.
    """
    result = _call_llm(
        system_prompt=(
            "You are a technical recruiter. Write a 3–4 sentence summary "
            "comparing the candidate's resume to the job description. "
            "Highlight matching skills, experience gaps, and overall fit."
        ),
        user_prompt=f"Job Description:\n{jd_text[:2000]}\n\nResume:\n{resume_text[:2000]}",
        max_tokens=400,
        temperature=0.3,
    )
    return result if result else _heuristic_summary(resume_text, jd_text)


def generate_interview_questions(resume_text: str, jd_text: str, count: int = 5) -> list[str]:
    """Generate technical interview questions based on resume + JD.
    
    Uses the configured LLM provider; falls back to generic questions.
    """
    result = _call_llm(
        system_prompt=(
            f"You are a technical interviewer. Generate exactly {count} concise "
            "interview questions that assess the candidate's fit based on their "
            "resume and the job description. Mix technical and behavioural questions. "
            "Return ONLY the questions, one per line, numbered."
        ),
        user_prompt=f"Job Description:\n{jd_text[:2000]}\n\nResume:\n{resume_text[:2000]}",
        max_tokens=500,
        temperature=0.4,
    )
    
    if result:
        questions = [q.lstrip("0123456789. )-*•").strip() for q in result.split("\n") if q.strip() and len(q.strip()) > 10]
        if len(questions) >= count:
            return questions[:count]
        # Backfill if LLM generated fewer than requested count
        fallbacks = _fallback_questions(count)
        for fb in fallbacks:
            if fb not in questions and len(questions) < count:
                questions.append(fb)
        return questions[:count]

    return _fallback_questions(count)


# ─── Fallback helpers ─────────────────────────────────────────────────────────

def _heuristic_summary(resume_text: str, jd_text: str) -> str:
    resume_skills = set(_extract_skills(resume_text))
    jd_skills = set(_extract_skills(jd_text))
    matched = resume_skills & jd_skills
    missing = jd_skills - resume_skills

    lines = []
    if matched:
        lines.append(f"The candidate's skills match the JD in: {', '.join(sorted(matched)[:8])}.")
    if missing:
        lines.append(f"Missing/not mentioned skills: {', '.join(sorted(missing)[:6])}.")
    if not lines:
        lines.append("The candidate's profile has been parsed. No strong skill overlap detected.")

    lines.append("Review the full resume for detailed experience fit.")
    return " ".join(lines)


_KNOWN_TECH_SKILLS = {
    "python", "java", "javascript", "typescript", "go", "rust", "c++", "c#",
    "react", "angular", "vue", "node.js", "django", "flask", "fastapi",
    "sql", "postgresql", "mysql", "mongodb", "redis", "elasticsearch",
    "docker", "kubernetes", "aws", "gcp", "azure", "terraform",
    "machine learning", "deep learning", "nlp", "computer vision",
    "git", "ci/cd", "jenkins", "github actions",
}


def _extract_skills(text: str) -> list[str]:
    lower = text.lower()
    found = set()
    for skill in _KNOWN_TECH_SKILLS:
        if skill in lower:
            found.add(skill)
    return sorted(found)


def _fallback_questions(count: int) -> list[str]:
    pool = [
        "Describe your most challenging technical project and how you approached it.",
        "How do you stay current with industry trends and new technologies?",
        "Tell us about a time you worked in a cross-functional team.",
        "How do you handle conflicting priorities or deadlines?",
        "Describe a situation where you had to debug a complex production issue.",
        "What is your experience with agile / scrum methodologies?",
        "How do you ensure code quality in your projects?",
        "Walk us through your approach to designing a scalable system.",
    ]
    return pool[:count]
