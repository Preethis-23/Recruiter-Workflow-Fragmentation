"""Embedding and similarity service.

Supports multiple backends:
- **Ollama** embeddings (local, free)
- **OpenAI** embeddings (API-based)
- **TF-IDF** fallback (no external service needed)
"""

import re
import math
import logging
from typing import Optional
from collections import Counter

from recruiter_workflow.config import settings

logger = logging.getLogger(__name__)


# ─── TF-IDF based similarity (zero dependencies) ─────────────────────────────

# Concept & acronym expansion dictionary for domain relevance
_CONCEPT_SYNONYMS = {
    "sde": {"software", "engineer", "developer", "sde", "swe", "backend", "frontend", "fullstack", "programming"},
    "swe": {"software", "engineer", "developer", "sde", "swe", "backend", "frontend", "fullstack"},
    "intern": {"intern", "internship", "student", "b.tech", "college", "university", "undergraduate", "fresher", "entry"},
    "fresher": {"fresher", "entry", "graduate", "junior", "student", "b.tech"},
    "gcp": {"gcp", "google", "cloud", "bigquery", "vertex", "gke", "storage"},
    "aws": {"aws", "amazon", "ec2", "s3", "lambda", "ecs", "eks"},
    "k8s": {"kubernetes", "k8s", "container", "orchestration", "docker", "helm"},
    "ml": {"machine", "learning", "ml", "ai", "deep", "pytorch", "tensorflow", "scikit"},
    "devops": {"devops", "ci/cd", "terraform", "ansible", "docker", "kubernetes", "pipeline"}
}

def _tokenize(text: str) -> list[str]:
    """Tokenize alphanumeric characters and common tech terms."""
    return re.findall(r'[a-zA-Z0-9+#.]+', text.lower())


def _tf(tokens: list[str]) -> dict[str, float]:
    """Term frequency (normalized)."""
    counts = Counter(tokens)
    total = len(tokens) or 1
    return {t: c / total for t, c in counts.items()}


def _cosine_sim(v1: dict[str, float], v2: dict[str, float]) -> float:
    """Cosine similarity between two sparse vectors."""
    all_keys = set(v1) | set(v2)
    dot = sum(v1.get(k, 0) * v2.get(k, 0) for k in all_keys)
    mag1 = math.sqrt(sum(v ** 2 for v in v1.values())) or 1e-10
    mag2 = math.sqrt(sum(v ** 2 for v in v2.values())) or 1e-10
    return dot / (mag1 * mag2)


def compute_similarity_tfidf(text1: str, text2: str) -> float:
    """Compute calibrated semantic similarity between JD (text1) and Resume (text2).
    
    Combines sparse vector cosine similarity with conceptual coverage of key requirements,
    preventing severe length-dilution penalties when a concise JD is scored against a long CV.
    """
    t1 = [t for t in _tokenize(text1) if len(t) > 1 and t not in {"and", "the", "for", "with", "from", "in", "of", "to", "is", "a", "an"}]
    t2 = _tokenize(text2)
    t2_set = set(t2)

    if not t1 or not t2:
        return 0.0

    # 1. Cosine similarity
    tf1 = _tf(t1)
    tf2 = _tf(t2)
    cosine = _cosine_sim(tf1, tf2)

    # 2. Conceptual keyword coverage (acronyms, domain synonyms, core skills)
    hits = 0
    unique_t1 = list(set(t1))
    for term in unique_t1:
        syns = _CONCEPT_SYNONYMS.get(term, {term})
        if syns & t2_set:
            hits += 1
        elif any(term in token for token in t2_set if len(token) > 3):
            hits += 0.5

    coverage = hits / max(1, len(unique_t1))

    # Balanced calibrated score (65% concept coverage, 35% cosine density)
    calibrated = (cosine * 0.35) + (coverage * 0.65)
    return round(float(min(0.98, max(0.05, calibrated))), 4)


# ─── Ollama embeddings ───────────────────────────────────────────────────────

def compute_similarity_ollama(text1: str, text2: str) -> float:
    """Compute similarity using Ollama embeddings."""
    if settings.OLLAMA_MODEL not in ["nomic-embed-text", "mxbai-embed-large", "all-minilm"]:
        return compute_similarity_tfidf(text1, text2)
        
    try:
        import ollama
        client = ollama.Client(host=settings.OLLAMA_BASE_URL)
        
        emb1 = client.embed(model=settings.OLLAMA_MODEL, input=text1)["embeddings"][0]
        emb2 = client.embed(model=settings.OLLAMA_MODEL, input=text2)["embeddings"][0]
        
        # Cosine similarity
        import numpy as np
        v1 = np.array(emb1)
        v2 = np.array(emb2)
        sim = float(np.dot(v1, v2) / (np.linalg.norm(v1) * np.linalg.norm(v2) + 1e-10))
        return round(max(0.0, sim), 4)
    except Exception as e:
        logger.warning(f"Ollama embedding failed, falling back to TF-IDF: {e}")
        return compute_similarity_tfidf(text1, text2)


# ─── OpenAI embeddings ──────────────────────────────────────────────────────

def compute_similarity_openai(text1: str, text2: str) -> float:
    """Compute similarity using OpenAI embeddings."""
    try:
        import openai
        client = openai.OpenAI(api_key=settings.OPENAI_API_KEY)
        
        resp = client.embeddings.create(
            model="text-embedding-3-small",
            input=[text1[:8000], text2[:8000]],
        )
        
        import numpy as np
        v1 = np.array(resp.data[0].embedding)
        v2 = np.array(resp.data[1].embedding)
        sim = float(np.dot(v1, v2) / (np.linalg.norm(v1) * np.linalg.norm(v2) + 1e-10))
        return round(max(0.0, sim), 4)
    except Exception as e:
        logger.warning(f"OpenAI embedding failed, falling back to TF-IDF: {e}")
        return compute_similarity_tfidf(text1, text2)


# ─── Main dispatch ───────────────────────────────────────────────────────────

def compute_similarity(text1: str, text2: str) -> float:
    """Compute similarity between two texts using the configured provider.
    
    Falls back gracefully: Cloud OpenAI / Ollama → local TF-IDF matcher.
    """
    provider = settings.LLM_PROVIDER.lower()
    
    try:
        if provider == "ollama":
            return compute_similarity_ollama(text1, text2)
        elif provider == "openai" and settings.OPENAI_API_KEY:
            return compute_similarity_openai(text1, text2)
        else:
            return compute_similarity_tfidf(text1, text2)
    except Exception as e:
        logger.warning(f"Cloud/Provider embedding error ({e}), engaging local TF-IDF fallback.")
        return compute_similarity_tfidf(text1, text2)
