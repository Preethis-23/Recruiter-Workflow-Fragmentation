import os
from typing import Optional

from pypdf import PdfReader
from docx import Document


def extract_text(file_path: str) -> str:
    """Extract text from a PDF or DOCX file. Returns raw text."""
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"File not found: {file_path}")

    ext = os.path.splitext(file_path)[1].lower()

    if ext == ".pdf":
        return _extract_pdf(file_path)
    elif ext == ".docx":
        return _extract_docx(file_path)
    else:
        raise ValueError(f"Unsupported file type: '{ext}'. Only .pdf and .docx are supported.")


def _extract_pdf(file_path: str) -> str:
    reader = PdfReader(file_path)
    pages = []
    for page in reader.pages:
        text = page.extract_text()
        if text:
            pages.append(text)
    return "\n".join(pages)


def _extract_docx(file_path: str) -> str:
    doc = Document(file_path)
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
    return "\n".join(paragraphs)


import re

def extract_email_from_text(raw_text: str) -> Optional[str]:
    """Robust multi-pass email extraction from raw resume text."""
    if not raw_text:
        return None

    # Step 1: Clean known icons, font ligatures, unicode symbols, envelope artifacts, and prefixes
    cleaned_text = re.sub(r'(?i)envel[^\w]*pe', ' ', raw_text)
    cleaned_text = re.sub(r'[\u2700-\u27bf\U0001f300-\U0001f9ff\u2600-\u26ff]', ' ', cleaned_text)
    cleaned_text = re.sub(r'(?i)\b(e-?mail|mailto|contact|email)\s*:\s*', '', cleaned_text)

    # Step 2: Standard regex email search
    standard_pattern = r"\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b"
    matches = re.findall(standard_pattern, cleaned_text)
    if matches:
        # Return first valid email, stripping any accidental leading/trailing punctuation
        for m in matches:
            email_candidate = m.strip(" .:,;<>(){}[]")
            if "@" in email_candidate and "." in email_candidate.split("@")[-1]:
                return email_candidate.lower()

    # Step 3: Obfuscated or spaced email regex search (e.g. name @ domain . com or name [at] domain . com)
    obfuscated_pattern = r"\b([a-zA-Z0-9._%+-]+)\s*(?:@|\[at\]|\(at\))\s*([a-zA-Z0-9.-]+)\s*(?:\.|\[dot\]|\(dot\))\s*([a-zA-Z]{2,})\b"
    obf_match = re.search(obfuscated_pattern, cleaned_text, re.IGNORECASE)
    if obf_match:
        user, domain, tld = obf_match.groups()
        return f"{user}@{domain}.{tld}".lower()

    return None


def parse_resume_sections(raw_text: str) -> dict[str, Optional[str]]:
    """Heuristic-based parsing of raw resume text into structured sections."""
    lines = raw_text.split("\n")
    sections = {
        "candidate_name": None,
        "email": extract_email_from_text(raw_text),
        "phone": None,
        "education": None,
        "skills": None,
        "projects": None,
        "experience": None,
        "certifications": None,
    }

    current_section: Optional[str] = None
    section_content: dict[str, list[str]] = {
        "education": [],
        "skills": [],
        "projects": [],
        "experience": [],
        "certifications": [],
    }

    for line in lines:
        stripped = line.strip()
        if not stripped:
            continue

        # Extract phone if not present
        if not sections["phone"]:
            phone_match = re.search(
                r"(\+?\d{1,4}[-.\s]?)?(?:\(?\d{2,5}\)?[-.\s]?)?\d{3,5}[-.\s]?\d{4,5}", stripped
            )
            if phone_match and len(re.sub(r"\D", "", phone_match.group(0))) >= 10:
                sections["phone"] = phone_match.group(0).strip()

        # Section headers (supports variations like "Technical Skills & Tools", "Professional Experience", etc.)
        lower = stripped.lower()
        clean_header = re.sub(r"[:\-\u2014]+$", "", lower).strip()
        header_match = re.match(
            r"^(education|academic\s*background|skills|technical\s*skills|core\s*skills|key\s*skills|skills\s*(?:&|and)\s*technologies|tech\s*stack|projects|academic\s*projects|personal\s*projects|key\s*projects|experience|work\s*experience|professional\s*experience|internship\s*experience|internships|certifications|certificates|achievements|competitions(?:\s*(?:&|and)\s*problem\s*solving)?|summary|profile)$",
            clean_header,
        )
        if header_match:
            key = header_match.group(1)
            if any(w in key for w in ("experience", "internship")):
                key = "experience"
            elif any(w in key for w in ("skill", "tech")):
                key = "skills"
            elif "project" in key:
                key = "projects"
            elif "education" in key or "academic" in key:
                key = "education"
            elif any(w in key for w in ("certif", "achiev", "competition")):
                key = "certifications"
            else:
                key = None
            current_section = key
            continue

        # Name heuristic: first non-empty, non-email, non-phone, short line
        if not sections["candidate_name"] and len(stripped) < 60 and not re.search(r"[@()\d{5,}]", stripped):
            sections["candidate_name"] = stripped

        if current_section and current_section in section_content:
            section_content[current_section].append(stripped)

    for key, lines_list in section_content.items():
        if lines_list:
            sections[key] = "\n".join(lines_list)

    return sections


_KNOWN_SKILLS_CATALOG = [
    "Python", "JavaScript", "TypeScript", "Java", "C", "C++", "C#", "Go", "Rust", "SQL", "NoSQL",
    "FastAPI", "Django", "Flask", "React", "Next.js", "Node.js", "Express", "Angular", "Vue",
    "HTML", "CSS", "TailwindCSS", "GraphQL", "REST APIs", "Pydantic", "SQLAlchemy",
    "PostgreSQL", "MySQL", "SQLite", "MongoDB", "Redis", "Celery", "RabbitMQ", "Kafka",
    "Docker", "Kubernetes", "AWS", "GCP", "Azure", "Terraform", "CI/CD", "Linux", "Git",
    "PyTorch", "TensorFlow", "Keras", "Scikit-learn", "NumPy", "Pandas", "Hugging Face",
    "LangChain", "LangGraph", "RAG", "LLMs", "NLP", "Computer Vision", "MLOps", "Machine Learning",
    "Deep Learning", "Prompt Engineering", "Selenium", "Playwright", "pytest", "Figma",
]


def extract_all_skills(raw_text: Optional[str] = None, skills_text: Optional[str] = None) -> list[str]:
    """Extract every important skill cleanly from parsed skills and full resume text."""
    seen: dict[str, str] = {}

    def _add(token: str):
        cleaned = re.sub(r"^[•\-*]\s*", "", token).strip(" .;|")
        # Strip category prefixes like "Languages: Python" -> "Python"
        if ":" in cleaned:
            cleaned = cleaned.split(":", 1)[1].strip()
        if not cleaned or len(cleaned) > 45:
            return
        key = cleaned.lower()
        if key not in seen:
            seen[key] = cleaned

    if skills_text:
        for line in str(skills_text).replace("\n", ",").split(","):
            _add(line)

    if raw_text:
        for skill in _KNOWN_SKILLS_CATALOG:
            pattern = r"(?<![A-Za-z0-9])" + re.escape(skill) + r"(?![A-Za-z0-9])"
            if re.search(pattern, raw_text, re.IGNORECASE):
                if skill.lower() not in seen:
                    seen[skill.lower()] = skill

    return list(seen.values())
