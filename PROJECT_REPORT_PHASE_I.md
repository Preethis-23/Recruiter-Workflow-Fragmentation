# UNIFIED AGENTIC AI RECRUITMENT PLATFORM  21AD711 PROJECT PHASE I

**Submitted by**

| Student Name | Register Number |
| :--- | :--- |
| KANIKA S | 714023243061 |
| MALLEESHWAR V | 714023243074 |
| MOUCIHASRI TN | 714023243084 |
| PRIYADHARSHINI S | 714023243103 |

in partial fulfillment for the award of the degree  
of  
**BACHELOR OF TECHNOLOGY**  
in  
**ARTIFICIAL INTELLIGENCE AND DATA SCIENCE**  

**SRI SHAKTHI INSTITUTE OF ENGINEERING AND TECHNOLOGY**  
*(An Autonomous Institution, Accredited by NAAC with “A” Grade)*  
COIMBATORE – 641062  

**ANNA UNIVERSITY: CHENNAI-600025**  
**NOVEMBER 2026**

---

## BONAFIDE CERTIFICATE

**ANNA UNIVERSITY: CHENNAI 600-025**  
**BONAFIDE CERTIFICATE**

Certified that this report titled **“UNIFIED AGENTIC AI RECRUITMENT PLATFORM”** is the bonafide work of **"KANIKA S (714023243061), MALLEESHWAR V (714023243074), MOUCIHASRI TN (714023243084), PRIYADHARSHINI S (714023243103)”** who have carried out this project work under our supervision.

| SIGNATURE | SIGNATURE |
| :--- | :--- |
| **Dr. N.M.SARAVANAKUMAR** | **Dr. KAMALAVENI V** |
| HEAD OF THE DEPARTMENT | ASSISTANT PROFESSOR |
| Department of Artificial Intelligence and Data Science | Department of Artificial Intelligence and Data Science |
| Sri Shakthi Institute of Engineering and Technology | Sri Shakthi Institute of Engineering and Technology |
| Coimbatore - 641062 | Coimbatore - 641062 |

Submitted for Anna University project viva voce examination held on ....................

**INTERNAL EXAMINER** &emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp; **EXTERNAL EXAMINER**

---

## ACKNOWLEDGEMENT

I sincerely express my deepest gratitude to **Dr. S. THANGAVELU**, Chairman, SSIET for his continuous encouragement throughout our studies.

I would like to extend my special thanks to **Mr. T. DEEPAN**, Secretary, **Mr. T. SHEELAN**, Joint Secretary and **Dr. N. M. SARAVANAKUMAR**, Principal for their magnanimity in allowing us to avail the facilities in this department.

I hereby acknowledge and express my sincere gratitude to **Dr. N. M. SARAVANAKUMAR**, Professor and Head of the Artificial Intelligence and Data Science department for his continuous support in carrying out the project work.

I would like to thank my beloved project coordinator **Dr. KAMALAVENI V**, Assistant Professor of Artificial Intelligence and Data Science Department and my project guide **Dr. KAMALAVENI V**, Assistant Professor of Artificial Intelligence and Data Science Department for her valuable technical discussion and guidance during project work.

I acknowledge my thanks to the teaching and non-teaching staffs of our department, our beloved parents and our friends, for their help provided during the development of our project.

**KANIKA S**  
**MALLEESHWAR V**  
**MOUCIHASRI TN**  
**PRIYADHARSHINI S**

---

## ABSTRACT

Recruiters receive a large number of resumes for a single job opening, yet the hiring workflow is fragmented across applicant tracking systems, document viewers, spreadsheets, email clients and calendaring software. Reviewing each resume manually is time-consuming, while conventional keyword-based screening overlooks relevant candidates who describe equivalent skills with different terminology — for example, a candidate listing BigQuery, Cloud Storage and Vertex AI may never mention the exact string GCP. This project presents the Unified Agentic AI Recruitment Platform, a single web platform and background engine that brings the whole recruiter workflow together: job description management, resume upload and parsing, semantic ranking, explainable shortlisting, autonomous agent assistance, email outreach and clash-aware interview scheduling.

The platform is implemented with Python 3.11 and Django 5.x as the web gateway, PostgreSQL 15 with SQLAlchemy 2.0 as the data engine, and Celery 5.x with Redis 7 for background work, deployed with Docker on AWS EC2. Resumes in PDF and DOCX formats are parsed deterministically with pypdf and python-docx, deduplicated by SHA-256 hash, and ranked against the job description by a two-tier matching funnel: dense vector embeddings (Ollama / OpenAI) with a local TF-IDF fallback, job-description skill expansion, and a 0.65 shortlisting threshold. Shortlisted candidates receive an LLM-generated summary, fit explanation and five tailored interview questions. An autonomous LLM agent (Google Gemini / Ollama LLaMA) executes natural-language recruiter instructions through typed tools over the real database — rank, shortlist, summarise, generate questions and draft emails — while batch decisions, templated / personalised email and a visual calendar complete the pipeline.

On the seeded benchmark corpus (11 job descriptions, 77 resumes, 228 candidate records), the local TF-IDF engine sustains 6,012 comparisons per second at 0.167 ms per match, with 56.70 ms average DOCX parsing, 82.40 ms PDF parsing and 4.20 ms failover to TF-IDF when the embedding service fails. The platform is a decision-support tool, not an autonomous hiring authority: scores and LLM outputs require recruiter review and are not validated predictions of job performance.

**Keywords:** Artificial Intelligence, Agentic AI, Recruitment Automation, Resume Parsing, Semantic Similarity, TF-IDF, Dense Embeddings, Candidate Ranking, Explainable AI, Django, SQLAlchemy, Celery.

---

## TABLE OF CONTENTS

| Chapter No. | Title | Page No. |
| :---: | :--- | :---: |
| | **Acknowledgement** | **v** |
| | **Abstract** | **vi** |
| | **List of Figures** | **ix** |
| | **List of Tables** | **x** |
| **1** | **INTRODUCTION** | **1** |
| | 1.1 Overview of the Project | 1 |
| | 1.2 Background and Motivation | 1 |
| | 1.3 Problem Statement | 1 |
| | 1.4 Objectives of the Project | 1 |
| | 1.5 Scope of the Project | 2 |
| | 1.6 Significance and Applications | 2 |
| **2** | **LITERATURE REVIEW** | **3** |
| | 2.1 Evolution of Data Analytics Systems | 3 |
| | 2.2 Traditional Resume Screening Approaches | 3 |
| | 2.3 Automated Resume Parsing and Information Extraction | 3 |
| | 2.4 Natural Language Processing and Semantic Matching | 3 |
| | 2.5 Artificial Intelligence in Recruitment | 3 |
| | 2.6 Machine Learning and Candidate Ranking Techniques | 4 |
| | 2.7 Bias Reduction and Explainable Recruitment Systems | 4 |
| | 2.8 Candidate Evaluation and Visualisation | 4 |
| | 2.9 Automated Reporting Systems | 4 |
| | 2.10 Research Gaps Identified | 4 |
| **3** | **SYSTEM REQUIREMENTS AND FEASIBILITY ANALYSIS** | **6** |
| | 3.1 Existing System | 6 |
| | 3.2 Limitations of Existing Systems | 6 |
| | 3.3 Proposed System | 6 |
| | 3.4 Functional Requirements | 6 |
| | 3.5 Non-Functional Requirements | 7 |
| | 3.6 Hardware Requirements | 8 |
| | 3.7 Software Requirements | 8 |
| | 3.8 Feasibility Study | 9 |
| | 3.9 Technology Selection and Justification | 9 |
| **4** | **SYSTEM DESIGN AND ARCHITECTURE** | **10** |
| | 4.1 Overall System Architecture | 10 |
| | 4.2 Frontend Architecture | 10 |
| | 4.3 Backend Architecture | 10 |
| | 4.4 Application Workflow and Communication | 10 |
| | 4.5 Resume Processing Architecture | 11 |
| | 4.6 Job Description and Skill Extraction Architecture | 11 |
| | 4.7 Semantic Matching Architecture | 11 |
| | 4.8 Candidate Scoring and Ranking Architecture | 11 |
| | 4.9 Automated Report Generation Architecture | 11 |
| **5** | **MODULE DESCRIPTION AND FUNCTIONAL WORKFLOW** | **12** |
| | 5.1 Resume Upload and Validation Module | 12 |
| | 5.2 Resume Parsing and Information Extraction Module | 12 |
| | 5.3 Automated Data Preprocessing Module | 12 |
| | 5.4 Exploratory Data Analysis Module | 12 |
| | 5.5 Semantic Matching and Skill Evaluation Module | 12 |
| | 5.6 Skill Gap and Evidence Checking Module | 12 |
| | 5.7 Candidate Visualisation Module | 12 |
| | 5.8 Screening Results and CSV Export Module | 13 |
| | 5.9 Integration of All Functional Modules | 13 |
| **6** | **IMPLEMENTATION AND TECHNOLOGIES USED** | **14** |
| | 6.1 Development Environment | 14 |
| | 6.2 Frontend Implementation | 14 |
| | 6.3 Backend and API Implementation | 14 |
| | 6.4 Resume Processing Implementation | 14 |
| | 6.5 AI and Machine Learning Implementation | 14 |
| | 6.6 Candidate Evaluation and Explainability | 14 |
| | 6.7 Result Visualisation and Export Implementation | 15 |
| | 6.8 Application Deployment and Execution | 15 |
| **7** | **TESTING, RESULTS AND PERFORMANCE ANALYSIS** | **16** |
| | 7.1 Testing Strategy | 16 |
| | 7.2 Unit Testing | 16 |
| | 7.3 Integration Testing | 16 |
| | 7.4 Machine Learning Model Evaluation | 16 |
| | 7.5 Performance and Memory Analysis | 16 |
| | 7.6 Results and Output Discussion | 17 |
| | 7.7 Screenshots of the Application | 17 |
| | 7.8 Limitations of the Proposed System | 19 |
| **8** | **CONCLUSION AND FUTURE ENHANCEMENTS** | **20** |
| | 8.1 Conclusion | 20 |
| | 8.2 Project Contributions | 20 |
| | 8.3 Future Enhancements | 20 |
| | **References** | **21** |
| | **Appendix A – Sample Dataset** | **22** |
| | **Appendix B – API Endpoint Documentation** | **23** |
| | **Appendix C – Test Cases and Results** | **24** |
| | **Appendix D – Installation and Execution Guide** | **25** |

---

## LIST OF FIGURES

| Figure No. | Title | Page No. |
| :---: | :--- | :---: |
| Figure 4.1 | Overall system architecture — client, Django gateway, Redis broker, Celery workers, AI engine and PostgreSQL data tier | 10 |
| Figure 4.2 | Frontend architecture — single-page interface, auto-hide sidebar, candidate profile modal and synchronised views | 10 |
| Figure 4.3 | Resume processing and information extraction pipeline — upload, SHA-256 hash, text extraction, heuristics and section chunking | 10 |
| Figure 4.4 | Job description analysis and skill expansion — required skills expanded to conceptual synonyms (e.g. GCP → BigQuery, GKE, Vertex AI) | 10 |
| Figure 4.5 | Semantic matching and candidate comparison — two-tier embedding / TF-IDF funnel with 0.65 threshold | 10 |
| Figure 4.6 | Candidate scoring, ranking and explainability — score, summary, explanation and interview questions | 10 |
| Figure 4.7 | Decoupled Architecture: Web Gateway (Django) vs. AI Data Engine (SQLAlchemy) | 11 |
| Figure 4.8 | End-to-End Recruitment Workflow and State Transition Engine | 11 |
| Figure 5.1 | Relational Data Model and Entity Relationship Diagram (ERD) | 13 |
| Figure 7.1 | Screenshots of the application — Open Roles, Candidates, Resume Repository and AI Agent Console | 17 |

---

## LIST OF TABLES

| Table No. | Title | Page No. |
| :---: | :--- | :---: |
| Table 2.1 | Research gaps and the corresponding design responses | 3 |
| Table 3.1 | Limitations of existing screening options | 6 |
| Table 3.2 | Functional requirements (FR1–FR12) | 6 |
| Table 3.3 | Non-functional requirements (NFR1–NFR8) | 7 |
| Table 3.4 | Hardware requirements | 7 |
| Table 3.5 | Software requirements and stack | 8 |
| Table 3.6 | Technology selection and justification | 9 |
| Table 6.1 | Commands for installing, running and testing | 14 |
| Table 7.1 | Measured performance on the seeded benchmark corpus | 16 |
| Table A.1 | Database schema — key tables and fields | 22 |
| Table B.1 | REST API endpoints | 23 |
| Table C.1 | Representative test cases and results | 24 |

---

# CHAPTER - 1
# INTRODUCTION

### 1.1 Overview of the Project
The Unified Agentic AI Recruitment Platform is a unified web platform and background engine built to streamline the entire hiring process. Instead of jumping between different tools to parse resumes, rank candidates, schedule interviews and draft emails, this system brings everything together into a single recruiter workflow. A recruiter creates a job description, uploads resumes, and the system parses documents, scores candidates, explains the score, shortlists through an autonomous agent, sends outreach and books interviews — all from one dashboard.

The platform is implemented with Python 3.11 and Django 5.x as the web gateway, PostgreSQL 15 with SQLAlchemy 2.0 as the data engine, Celery 5.x with Redis 7 for background work, and Docker with AWS EC2 for deployment. For intelligence it combines a deterministic local TF-IDF similarity pipeline with dense vector embeddings (Ollama / OpenAI) and a generative LLM layer (Google Gemini / Ollama LLaMA) for summaries, fit rationale and interview questions. The repository for the project is https://github.com/Preethis-23/Recruiter-Workflow-Fragmentation.

### 1.2 Background and Motivation
Hiring is a pipeline, but recruiters experience it as fragments. A job is posted in an applicant tracking system, resumes are read in a document viewer, comparison happens in a spreadsheet, communication happens in an email client, and scheduling happens in a calendar tool. Every hand-off loses context: a score computed in one tool is not visible in another, a candidate approved in email is not updated in the tracker, and a scheduled interview is not linked to the resume that justified it.

At the same time, application volumes keep rising. Screening 200 resumes for a single technical requisition consumes 18 to 25 recruiter hours when done manually. Keyword filters were introduced to cope with volume, but they create a second problem: they reject high-calibre candidates who describe the same capability with different vocabulary. A candidate who lists BigQuery, Cloud Storage and Vertex AI may never mention the exact string GCP, yet is plainly a GCP candidate. The motivation for this project is therefore twofold — remove fragmentation, and replace brittle keyword matching with semantic, explainable matching.

### 1.3 Problem Statement
Recruiters face difficulties in efficiently identifying and evaluating suitable candidates because the hiring workflow is fragmented across at least five disconnected silos — ATS, document viewers, spreadsheets, email clients and calendaring software. This fragmentation causes high latency and recruiter fatigue, lexical bias and mismatch from Boolean keyword filters, and process leakage and drop-off when delays occur between ingestion, evaluation and scheduling. There is a need for a single unified platform that ingests resumes, ranks them semantically with a resilient fallback, explains each ranking, automates outreach and scheduling, and keeps every candidate in one auditable pipeline.

### 1.4 Objectives of the Project
• **O1:** Accept multiple candidate resumes in PDF and DOCX formats along with a job description for automated screening.  
• **O2:** Extract candidate information — contact details, skills, education, experience and projects — from resumes using deterministic parsing.  
• **O3:** Rank candidates using semantic similarity between resume content and job requirements, combining TF-IDF and dense embeddings.  
• **O4:** Evaluate candidates using a transparent score with a 0.65 shortlisting threshold, matched-skill reasoning and LLM-generated summaries.  
• **O5:** Automate the recruiter workflow with an autonomous LLM agent that can rank, shortlist, summarise, generate questions and draft emails from natural-language instructions.  
• **O6:** Automate outreach with templated and LLM-personalised emails for interview invites, offers, rejections and follow-ups.  
• **O7:** Provide clash-aware interview scheduling with a visual calendar, day breakdown and auto-generated virtual meeting links.  
• **O8:** Keep the web interface responsive by executing parsing, ranking, LLM synthesis and email dispatch asynchronously through Celery and Redis.  

### 1.5 Scope of the Project
The scope covers the complete recruiter workflow for a single hiring organisation: job description management, resume upload and parsing, candidate ranking, agent-assisted shortlisting, candidate lifecycle tracking, email outreach, and interview scheduling. It covers PDF and DOCX digital documents, English-language resumes, and a single-page web interface backed by REST APIs. It does not attempt to replace a full enterprise HRIS, payroll, offer management or background verification. Scanned image-only PDFs are flagged rather than silently mis-scored, and no OCR pipeline is claimed in this phase; layout-aware vision parsing is future work.

### 1.6 Significance and Applications
For recruiters, the system reduces screening time from hours to seconds for the first pass, while preserving human control over the final decision. For candidates, it reduces arbitrary rejection from exact-keyword filters and gives faster, more consistent communication. For engineering teams, it demonstrates a production pattern that is widely reusable: a decoupled web gateway plus a framework-agnostic data engine, a two-tier AI fallback for resilience, and an agent that operates only through typed tools over a real database. The same pattern applies to admissions screening, vendor evaluation, grant review and any workflow where documents must be ranked, explained and actioned.

The remainder of this report is organised as follows. Chapter 2 reviews related work. Chapter 3 specifies requirements and feasibility. Chapter 4 presents the system design. Chapter 5 describes each module. Chapter 6 describes implementation. Chapter 7 presents testing, results and performance analysis. Chapter 8 concludes and outlines future enhancements.

---

# CHAPTER - 2
# LITERATURE REVIEW

### 2.1 Evolution of Data Analytics Systems
Early recruitment software was a database with a search box: store resumes, retrieve them by keyword. Later applicant tracking systems added workflow states and email templates, but kept matching as Boolean search. The present generation adds statistical and neural language models that compare meaning rather than strings. This project sits in that third generation, but deliberately keeps a deterministic lexical engine underneath the neural engine so that the system still works when the neural service is unavailable, slow or expensive.

### 2.2 Traditional Resume Screening Approaches
Manual screening relies on human judgement and detailed resume review, but it is time-consuming and difficult to keep consistent across hundreds of resumes. Spreadsheet-based screening is familiar and simple for tracking, yet it requires manual data entry and comparison and offers no semantic understanding. Both approaches scale poorly and depend heavily on the individual reviewer, which is why organisations adopted automated filtering.

### 2.3 Automated Resume Parsing and Information Extraction
Resume parsing converts unstructured documents into structured fields. For digital PDF and DOCX files, text-layer extraction with libraries such as pypdf and python-docx is fast and reliable, and section boundaries can be recovered with heading heuristics. Contact details follow regular patterns and are recovered with regex. The limitation is layout: multi-column designer resumes and scanned images break sequential extraction. This project therefore uses deterministic parsing for digital documents and validates extracted length, warning when a document yields too little text instead of inventing fields.

### 2.4 Natural Language Processing and Semantic Matching
The classical vector-space model represents documents as TF-IDF weighted term vectors and compares them with cosine similarity. It is fast, deterministic and explainable, but it treats BigQuery and GCP as unrelated tokens. Dense embeddings solve this by mapping paraphrases and related concepts to nearby vectors, so Kubernetes orchestration and container management score as similar. The literature therefore favours hybrid systems: a fast lexical pass for the full corpus, and a dense or generative pass for the shortlist. This project implements exactly that hybrid.

### 2.5 Artificial Intelligence in Recruitment
AI recruitment tools automate resume analysis with advanced language processing, but their evaluation methods are often difficult to interpret and transparency depends on the system. Generative LLMs can summarise a career and justify a fit, yet they are expensive and slow when applied to every applicant, and they can hallucinate. The design response in this project is to use the LLM only where judgement adds value — summaries, explanations and tailored questions for candidates above the threshold — and to keep the bulk ranking in the cheap, deterministic tier.

### 2.6 Machine Learning and Candidate Ranking Techniques
Candidate ranking can be framed as scoring each resume against a job description and sorting by score. Similarity-based ranking needs no labelled training data, which suits hiring where labelled outcomes are scarce and biased. Supervised models need historical hiring decisions, which encode past bias. This project therefore uses unsupervised similarity ranking with an explicit threshold (0.65), a configurable funnel, and human-in-the-loop batch decisions, rather than a black-box classifier trained on past hires.

### 2.7 Bias Reduction and Explainable Recruitment Systems
Explainability in this project comes from three mechanisms: the score itself is a cosine similarity with a defined formula; the agent and the UI surface matched reasoning, summaries and questions so a recruiter can audit why a candidate ranked highly; and the funnel is explicit, so a recruiter can see who was rejected by threshold and why. The system does not claim to remove bias. It reduces one specific source of bias — exact-keyword rejection — and makes the remaining decision auditable. Personal-information handling, masking and fairness auditing remain important future work.

### 2.8 Candidate Evaluation and Visualisation
Recruiters find it difficult to compare candidates and interpret screening results when scores are presented as a bare number. Leaderboards, ranked tables, candidate profile modals with section-level detail, and a calendar view that shows interviews in context all serve the same purpose: turn a score into a decision. The frontend in this project follows a Linear- and Ashby-inspired executive design system for that reason — dense information, calm visual hierarchy, and one click from a score to the evidence behind it.

### 2.9 Automated Reporting Systems
Reporting in recruitment is usually an afterthought: export a spreadsheet at the end. In this system, reporting is the pipeline itself — every ranking, stage change, email and meeting is persisted in PostgreSQL, so the history of a candidate is queryable. Batch actions record how many candidates were updated, and the agent returns structured tables rather than free-form prose, so its work can be checked.

### 2.10 Research Gaps Identified

**Table 2.1: Research gaps and the corresponding design responses**

| Gap in existing practice | How this platform responds |
| :--- | :--- |
| Manual screening becomes time-consuming at volume | Automated parsing and screening of multiple resumes |
| Exact keyword matching overlooks semantically equivalent skills | Semantic similarity using dense embeddings with TF-IDF fallback |
| Rankings lack transparency and clear criteria | Explicit cosine score, 0.65 threshold, summaries and explanations |
| Tool fragmentation loses context between screening, email and calendar | One pipeline: ranking, agent, email and scheduling share the same candidate record |
| LLM applied to every resume is costly and slow | LLM used only for the shortlist above threshold |
| Recruiters cannot compare candidates or interpret results | Ranked views, profile modals, calendar and batch decisions |

These gaps define the proposed system in the next chapter.

---

# CHAPTER - 3
# SYSTEM REQUIREMENTS AND FEASIBILITY ANALYSIS

### 3.1 Existing System
The existing practice, as described in Chapter 1, is a set of disconnected tools: an ATS for postings and lists, document viewers for reading resumes, spreadsheets for comparison, email clients for outreach, and calendaring software for scheduling. Each tool holds part of the truth, and the recruiter is the integration layer, copying names, scores and dates between systems.

### 3.2 Limitations of Existing Systems

**Table 3.1: Limitations of existing screening options**

| Existing option | Strength | Limitation for the target user |
| :--- | :--- | :--- |
| Manual resume screening | Human judgement; detailed review | Time-consuming; inconsistent at large volumes |
| Spreadsheet-based screening | Familiar; simple tracking | Manual entry; no semantic understanding |
| Basic ATS platforms | Resume storage; keyword filtering | Exact-keyword dependency; overlooks semantically relevant skills |
| General AI recruitment tools | Automated analysis; advanced language processing | Evaluation may be difficult to interpret; transparency varies |
| Traditional keyword matching | Simple and fast | Does not capture contextual relevance or equivalent skill descriptions |

### 3.3 Proposed System
The proposed system is the Unified Agentic AI Recruitment Platform: a single web application where a recruiter manages job descriptions, uploads resumes, triggers ranking, inspects candidates, asks an autonomous agent to execute multi-step workflow instructions, sends emails and books interviews. Django serves the web gateway and REST APIs. SQLAlchemy owns the data model over PostgreSQL. Celery and Redis execute heavy work asynchronously. TF-IDF plus dense embeddings rank candidates, with automatic fallback. Gemini / Ollama LLaMA powers the agent, summaries, explanations and questions. Google Calendar integration and templated email complete the outreach loop.

### 3.4 Functional Requirements

**Table 3.2: Functional requirements (FR1–FR12)**

| ID | Requirement |
| :---: | :--- |
| FR1 | Create, list and delete job descriptions with title, department, description and required skills |
| FR2 | Upload PDF/DOCX resumes, compute SHA-256 hash, reject duplicates and unsupported formats |
| FR3 | Parse resumes: extract raw text, name, email, phone, education, experience and skills |
| FR4 | Rank candidates for a job description using TF-IDF and dense embeddings with automatic fallback |
| FR5 | Shortlist candidates at similarity >= 0.65 and move them through Screening, Interview, Offer, Hired and Rejected states |
| FR6 | Generate LLM candidate summary, fit explanation and five tailored interview questions for shortlisted candidates |
| FR7 | Provide an autonomous agent console that executes natural-language instructions via typed tools |
| FR8 | Send templated / LLM-personalised emails: interview invite, offer, rejection and follow-up |
| FR9 | Schedule interviews with clash detection, duration, virtual meeting link and day breakdown |
| FR10 | Support batch accept / reject with automatic notification delivery |
| FR11 | Expose REST APIs for JDs, resumes, candidates, ranking, batch decisions, questions, email and agent chat |
| FR12 | Provide a health endpoint and background-job status so the UI never blocks on heavy work |

### 3.5 Non-Functional Requirements

**Table 3.3: Non-functional requirements (NFR1–NFR8)**

| ID | Quality | Requirement |
| :---: | :--- | :--- |
| NFR1 | Correctness | Scores must be computed from extracted resume text and the JD using the defined similarity formulas |
| NFR2 | Performance | TF-IDF ranking at 6,000+ comparisons/sec; web responses remain fast because heavy work is async |
| NFR3 | Availability | Two-tier fallback keeps matching available when the embedding/LLM service fails or rate-limits |
| NFR4 | Security | Validate uploads, enforce CSRF, never trust raw file content, and validate API inputs |
| NFR5 | Privacy | Resumes and candidate data are stored in the organisation database, not scattered across personal tools |
| NFR6 | Usability | One dashboard from upload to interview; clear rankings, explanations and confirmations |
| NFR7 | Maintainability | Modular services for parsing, matching, agent, email and calendar; framework-agnostic data layer |
| NFR8 | Honesty | Rankings are accompanied by score, summary and reasoning; failures fall back explicitly, not silently |

### 3.6 Hardware Requirements

**Table 3.4: Hardware requirements**

| Item | Minimum | Recommended |
| :--- | :--- | :--- |
| Processor | Dual-core processor | Intel Core i5 or equivalent |
| Memory | 4 GB | 8 GB RAM or more |
| Storage | Sufficient space for application and dependencies | At least 1 GB available, plus resume storage |
| Internet | Required for initial setup and cloud LLM/embeddings | Stable connection; local Ollama mode can run offline after model download |

### 3.7 Software Requirements

**Table 3.5: Software requirements and stack**

| Component | Version used | Role |
| :--- | :--- | :--- |
| Programming language | Python 3.11 | Core application |
| Web framework | Django 5.x | Web gateway, REST views, CSRF, static hosting |
| Database | PostgreSQL 15 (SQLite in local dev) | Persistence |
| ORM | SQLAlchemy 2.0 | Framework-agnostic data engine, pooling |
| Background tasks | Celery 5.x | Async parsing, ranking, LLM, email |
| Broker / cache | Redis 7 | Celery broker and ephemeral queue |
| Containerisation | Docker, Docker Compose | Repeatable deployment |
| Cloud | AWS EC2 (Ubuntu 22.04 LTS) | Production host |
| NLP / AI | TF-IDF (local) + Ollama / OpenAI embeddings | Lexical and dense matching |
| LLM | Google Gemini / Ollama LLaMA | Agent, summaries, questions, email synthesis |
| Resume parsing | pypdf, python-docx | PDF and DOCX text extraction |

### 3.8 Feasibility Study

#### 3.8.1 Technical feasibility
All components are mature open-source or managed services. Django, SQLAlchemy, Celery, Redis, PostgreSQL and Docker are standard production choices. TF-IDF needs no external service. Ollama provides a local embedding/LLM path, and Gemini / OpenAI provide a cloud path, so the system works in both connected and constrained environments.

#### 3.8.2 Economic feasibility
The expensive resource — LLM inference — is confined to the shortlist, not the full corpus. Ranking 1,000 resumes with TF-IDF or embeddings costs seconds and negligible tokens, whereas sending all 1,000 to a generative LLM would cost tens of dollars per requisition and tens of minutes under rate limits. The fallback therefore directly controls operating cost.

#### 3.8.3 Operational feasibility
The workflow mirrors how recruiters already think — JD, resumes, shortlist, interview, offer — so adoption needs no new mental model. Batch decisions, one-click email and a visual calendar remove the copy-paste steps that currently cause leakage. The agent console accepts plain English, lowering the learning curve further.

### 3.9 Technology Selection and Justification

**Table 3.6: Technology selection and justification**

| Choice | Alternatives considered | Justification |
| :--- | :--- | :--- |
| Django 5.x | Flask, FastAPI | Full web gateway: routing, CSRF, sessions, static hosting and admin in one framework |
| SQLAlchemy 2.0 over Django ORM | Django ORM alone | Framework-agnostic models usable in Celery workers and scripts without django.setup(); client-side pooling with pool_pre_ping |
| Celery + Redis | Threading, synchronous calls | Heavy work off the request path; retries and horizontal workers |
| TF-IDF + dense embeddings | LLM-only ranking | Deterministic, fast, cheap bulk pass plus semantic accuracy where it matters |
| Gemini / Ollama LLaMA | Single cloud LLM | Cloud quality with a local fallback; no single-vendor lock-in |
| Docker Compose | Bare-metal install | One command brings up db, redis, web and worker identically on any host |

---

# CHAPTER - 4
# SYSTEM DESIGN AND ARCHITECTURE

### 4.1 Overall System Architecture
The platform uses a decoupled, multi-tier reactive architecture. The client is a minimalist single-page interface in vanilla JavaScript. Django is the web gateway. Redis is the broker. Celery workers form the background processing cluster. The AI and semantic engine provides TF-IDF, embeddings and LLM orchestration. PostgreSQL is the persistence tier, accessed through SQLAlchemy, with a local file store / S3 volume for uploaded documents.

Architecture flow (Figure 4.1, described): Client Layer — single-page interface; Gateway Tier — Django application server (Gunicorn / runserver), URL dispatcher and REST views, security and CSRF layer; Async Broker — Redis 7; Worker Layer — Celery workers for parsing, ranking, LLM synthesis and SMTP dispatch; AI Platform — TF-IDF engine, embedding service (Ollama / OpenAI), LLM orchestration (Gemini / Ollama LLaMA); Data Tier — SQLAlchemy 2.0 engine with QueuePool and pool_pre_ping, PostgreSQL 15 (SQLite in local dev), file store. The UI talks HTTP REST/JSON to Django; Django pushes heavy jobs to Redis; workers read and write through SQLAlchemy and call the AI engine; SQLAlchemy persists to PostgreSQL.

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Layer (Presentation Tier)"]
        UI["Minimalist Single Page Application\n(Vanilla JS / CSS Variables / Linear-Ashby Design)"]
    end

    subgraph GatewayLayer ["Web & Gateway Tier (Django 5.x)"]
        WSGI["Django App Server (Gunicorn / Runserver)"]
        Router["URL Dispatcher & REST Endpoints (/api/)\n(recruiter_workflow_django)"]
        AuthMiddleware["Security, CORS & CSRF Validation Layer"]
    end

    subgraph AsyncBroker ["Task Broker & In-Memory Layer"]
        Redis[("Redis 7 In-Memory Message Broker\n& Ephemeral Result Backend")]
    end

    subgraph WorkerLayer ["Background Processing Cluster (Celery 5.x)"]
        Worker1["Celery Worker: PDF / DOCX Document Parser"]
        Worker2["Celery Worker: Vector Scoring & Ranking"]
        Worker3["Celery Worker: LLM Candidate Synthesis"]
        Worker4["Celery Worker: Async SMTP Outreach Dispatch"]
    end

    subgraph AIPlatform ["AI & Semantic Evaluation Engine"]
        TFIDF["Tier-2 Engine: Local TF-IDF Vector Space\n(Sub-millisecond Lexical Scoring)"]
        EmbedEngine["Tier-1 Engine: Dense Semantic Embeddings\n(Ollama nomic-embed-text / OpenAI)"]
        LLM["Generative LLM Orchestration Layer\n(Google Gemini 1.5 Pro / Ollama LLaMA 3.2)"]
    end

    subgraph DataStorage ["Data Persistence Tier"]
        SQLA["SQLAlchemy 2.0 ORM Engine\n(QueuePool: 10 Conns, 20 Max Overflow, pool_pre_ping=True)"]
        Postgres[("PostgreSQL 15 Production Database\n(SQLite3 in Local Dev Environment)")]
        FileStore[("File Storage System\n(Local Uploads Volume / AWS S3 Bucket)")]
    end

    UI <-->|HTTP REST / JSON Payload| WSGI
    WSGI --> Router
    Router --> AuthMiddleware
    Router <-->|Direct Low-Latency Reads| SQLA
    Router -->|Push Asynchronous Tasks (HTTP 202)| Redis
    Redis --> WorkerLayer
    WorkerLayer <-->|Transactional State Sync| SQLA
    WorkerLayer <-->|Embeddings & Inference Calls| AIPlatform
    SQLA <-->|Connection Pool Transactions| Postgres
    WorkerLayer <-->|Read / Write Binary Resumes| FileStore
```
<center><strong>Figure 4.1: Overall system architecture — client, Django gateway, Redis broker, Celery workers, AI engine and PostgreSQL data tier</strong></center>

---

### 4.2 Frontend Architecture
The frontend is vanilla JavaScript with ES modules, CSS variables and a Linear / Ashby-inspired design system: neutral zinc palette (#FAFAF8 background, #FFFFFF panels, #E7E5E4 borders, #0C0A09 text). There is no build step and no frontend framework dependency, which keeps the code small and auditable. Key interactions are custom-built: an auto-hide sidebar with a 24px edge sensor that expands on hover, custom animated dropdowns with cubic-bezier transitions and 180-degree chevron rotation, a candidate profile modal with backdrop blur, section help badges and Esc dismissal, and synchronised view navigation — clicking a job card goes to Candidates filtered by that role with a Back to Job Descriptions banner, preserving filter state.

```mermaid
flowchart TD
    subgraph UI_Shell ["Application Window & Interaction Shell"]
        Sensor["24px Left Edge Sensor\n(Auto-Hide Trigger)"] -->|Hover Trigger| Sidebar["Collapsible Nav Sidebar\n• Job Descriptions\n• Resumes\n• Candidates\n• Calendar\n• Agent Console"]
        Theme["CSS Variables Engine\n(Neutral Zinc Theme #FAFAF8)"]
    end

    subgraph ViewRouter ["Stateful View Switcher"]
        V1["Job Descriptions View\n(Roles Grid, Filter, New Role)"]
        V2["Resume Repository View\n(Drag & Drop Dropzone, Table)"]
        V3["Candidates Pipeline View\n(Segmented Fit Tabs, Bulk Actions)"]
        V4["Calendar & Scheduling View\n(Day Matrix, Clash Resolver)"]
        V5["AI Agent Console\n(Natural Language Prompt Bar)"]
    end

    subgraph ModalSystem ["Unified Candidate Profile Modal System"]
        ModalHeader["Compact Hero Header (Avatar, Score Pill, Actions)"]
        Tab1["Tab 1: Evaluation & Stage (4-Pill Stage Bar, Scorecard)"]
        Tab2["Tab 2: AI Analysis (Match Score, Summary, 5 Questions)"]
        Tab3["Tab 3: Outreach & Schedule (Email Composer, Slot Picker)"]
    end

    Sidebar --> ViewRouter
    V1 -->|Drill Down Role| V3
    V3 -->|Inspect Candidate| ModalSystem
    ModalSystem --> Tab1 & Tab2 & Tab3
```
<center><strong>Figure 4.2: Frontend architecture — single-page interface, auto-hide sidebar, candidate profile modal and synchronised views</strong></center>

---

### 4.3 Backend Architecture
Django owns HTTP dispatch, session and static hosting, CSRF and security validation, and the REST endpoints under /api/. It does not own the domain model. The domain model lives in SQLAlchemy, in recruiter_workflow/, so the same models, services and schemas can be imported by Django views, Celery tasks, CLI scripts and tests without initialising Django. Pydantic v2 schemas hydrate from SQLAlchemy models with from_attributes = True, giving typed validation for AI and agent tool pipelines without Django ModelForms or DRF serializers.

Connection pooling is engineered for long-running workers. Django binds connections to the request cycle, so a Celery worker doing multi-minute LLM work can lose its connection to a firewall or idle_session_timeout and crash with an OperationalError. SQLAlchemy is therefore configured in recruiter_workflow/database.py with pool_pre_ping = True (a SELECT 1 test before handing out a pooled connection, transparently recycling dead connections), pool_size = 10 and max_overflow = 20, bounding concurrency during burst uploads. SQLite uses check_same_thread = False in local development.

```mermaid
graph LR
    subgraph DjangoGateway ["Django 5.x Web Gateway Tier"]
        direction TB
        D1["HTTP Request Routing & Dispatch"]
        D2["CSRF & CORS Security Guards"]
        D3["REST API Serializers (/api/)"]
        D4["Static Asset & Session Management"]
    end

    subgraph SQLAlchemyEngine ["SQLAlchemy 2.0 AI Core Data Engine"]
        direction TB
        S1["Framework-Agnostic Domain Models"]
        S2["QueuePool (pool_size=10, max_overflow=20)"]
        S3["Active pool_pre_ping Connection Health Checks"]
        S4["Bidirectional Pydantic v2 Schema Hydration"]
    end

    subgraph Consumers ["Data Consumers & Execution Contexts"]
        direction TB
        C1["Django Web Views"]
        C2["Celery Background Workers"]
        C3["Autonomous Agent Execution Loop"]
        C4["Independent CLI & Benchmark Scripts"]
    end

    DjangoGateway -->|Imports Services & Models| SQLAlchemyEngine
    Consumers <-->|Isolated DB Sessions| SQLAlchemyEngine
```
<center><strong>Figure 4.7: Decoupled Architecture: Web Gateway (Django) vs. AI Data Engine (SQLAlchemy)</strong></center>

---

### 4.4 Application Workflow and Communication
A typical flow: (1) recruiter creates a JD; (2) recruiter uploads resumes — Django saves the binary, computes SHA-256, and enqueues a Celery task, returning HTTP 202 with a task id so the UI stays fluid; (3) the worker parses the document, hydrates the Resume model and persists it; (4) ranking is triggered — the worker computes similarities, persists scores, and applies the 0.65 funnel; (5) for shortlisted candidates the LLM generates a summary, explanation and five questions; (6) the recruiter uses batch decisions or the agent to advance candidates; (7) email and calendar actions are dispatched through Celery and recorded on the candidate.

```mermaid
sequenceDiagram
    autonumber
    actor Recruiter as Recruiter / UI Client
    participant Django as Django Web Gateway
    participant Redis as Redis 7 Broker
    participant Celery as Celery Worker Cluster
    participant AI as AI & LLM Engine
    participant DB as PostgreSQL (SQLAlchemy)

    Recruiter->>Django: POST /api/resumes/ (PDF/DOCX + JD Target)
    Django->>Django: Verify Format & Compute SHA-256 Checksum
    Django->>Redis: Enqueue parse_resume_task
    Django-->>Recruiter: HTTP 202 Accepted (Task ID)
    
    Redis->>Celery: Deliver parse_resume_task
    Celery->>DB: Extract Text & Insert Resume Model
    
    Recruiter->>Django: POST /api/candidates/rank/{jd_id}
    Django->>Redis: Enqueue rank_candidates_task
    Redis->>Celery: Deliver rank_candidates_task
    
    Celery->>AI: Vectorise & Score (Dense Embeddings / Fallback TF-IDF)
    AI-->>Celery: Cosine Similarity Scores (0.0 - 1.0)
    Celery->>DB: Persist Candidate Similarity Scores
    
    alt Candidate Score >= 0.65 (Shortlist Funnel)
        Celery->>AI: Trigger LLM Synthesis (Summary, Rationale, 5 Questions)
        AI-->>Celery: Generated Structured Evaluation
        Celery->>DB: Store ai_summary & match_explanation
    else Candidate Score < 0.65
        Celery->>DB: Mark Status as Sub-threshold / Direct Rejection Draft
    end
    
    Recruiter->>Django: GET /api/candidates/?jd_id={id}
    Django->>DB: Read Ranked Candidates Roster
    DB-->>Django: Return Candidates Roster
    Django-->>Recruiter: HTTP 200 OK (Sorted by Match Score)
```
<center><strong>Figure 4.8: End-to-End Recruitment Workflow and State Transition Engine</strong></center>

---

### 4.5 Resume Processing Architecture
Ingestion is in recruiter_workflow/services/parser_service.py. The pipeline checks the extension (PDF or DOCX, otherwise HTTP 400), extracts raw text (pypdf PdfReader page iteration for PDF; python-docx paragraph parsing for DOCX), normalises whitespace, then applies heuristics: RFC 5322 email regex, international/domestic phone regex, header extraction for the candidate name, and case-insensitive section-boundary chunking for Education, Experience / Work History, Technical Skills and Certifications. The parsed blocks hydrate the SQLAlchemy Resume model. Documents yielding very little text are flagged, because a scanned image-only PDF has no text layer to extract.

```mermaid
flowchart TD
    Upload[Raw Document Upload\nPDF / DOCX] --> ExtCheck{Format Validation}
    ExtCheck -->|Invalid Format| Reject[HTTP 400 Bad Request]
    ExtCheck -->|Valid Format| HashCalc[Compute SHA-256 Checksum]
    
    HashCalc --> DupCheck{Hash Exists in DB?}
    DupCheck -->|Yes| DupErr[Reject Duplicate Resume File]
    DupCheck -->|No| StreamExtract{Select Parsing Engine}

    StreamExtract -->|*.pdf| PDFEngine["pypdf.PdfReader Engine\n(In-Memory Stream Iteration)"]
    StreamExtract -->|*.docx| DOCXEngine["python-docx Engine\n(XML Paragraph Extraction)"]

    PDFEngine --> Normalizer[Whitespace & Linebreak Normalizer]
    DOCXEngine --> Normalizer

    Normalizer --> LengthGate{Text Length >= 50 Chars?}
    LengthGate -->|No| FlagScanned[Flag as Scanned / Image-Only Document]
    LengthGate -->|Yes| Heuristics[Heuristic Information Extraction Pipeline]

    Heuristics --> H1["Email Regex (RFC 5322 Standard)"]
    Heuristics --> H2["Phone Regex (Domestic & International)"]
    Heuristics --> H3["Candidate Name Header Extraction"]
    Heuristics --> H4["Section Boundary Regex Chunker\n(Education, Experience, Skills, Certifications)"]

    H1 & H2 & H3 & H4 --> Hydrate["Hydrate SQLAlchemy Resume Model\n(Preserve raw_text for Auditing)"]
    Hydrate --> PersistDB[("Commit to PostgreSQL Database")]
```
<center><strong>Figure 4.3: Resume processing and information extraction pipeline — upload, SHA-256 hash, text extraction, heuristics and section chunking</strong></center>

---

### 4.6 Job Description and Skill Extraction Architecture
A job description is stored with title, department, description and a comma-delimited required_skills field. When a JD is registered, required skill tags are expanded into conceptual synonyms — for example GCP expands to include BigQuery, GKE and Vertex AI — so that candidates who describe the same capability with different vocabulary are not lost. This expansion feeds both the TF-IDF and dense matching stages and is the direct answer to the lexical mismatch problem.

```mermaid
flowchart LR
    subgraph InputRequisition ["Requisition Specification"]
        JD["Job Description Payload\n• Title\n• Department\n• Description\n• Required Skills String"]
    end

    subgraph SkillExtractor ["Skill Tag Normalisation & Expansion"]
        Tokenize["Comma Delimited Tokenizer"]
        Clean["Case Normalisation & Whitespace Trimming"]
        Lookup["Conceptual Synonym Dictionary\n& Ontology Knowledge Base"]
    end

    subgraph ExpansionGraph ["Conceptual Expansion Mapping"]
        GCP["GCP"] --> GCP_Exp["BigQuery\nCloud Storage\nVertex AI\nGKE\nCloud Run"]
        K8S["Kubernetes"] --> K8S_Exp["K8s\nContainer Orchestration\nHelm\nDocker"]
        ML["Machine Learning"] --> ML_Exp["PyTorch\nTensorFlow\nScikit-Learn\nDeep Learning"]
    end

    subgraph VectorFeeder ["Vector Engine Feeding"]
        FeedTFIDF["Augment TF-IDF Query Vector"]
        FeedDense["Augment Dense Embedding Prompt Context"]
    end

    InputRequisition --> Tokenize --> Clean --> Lookup --> ExpansionGraph
    ExpansionGraph --> FeedTFIDF & FeedDense
```
<center><strong>Figure 4.4: Job description analysis and skill expansion — required skills expanded to conceptual synonyms (e.g. GCP → BigQuery, GKE, Vertex AI)</strong></center>

---

### 4.7 Semantic Matching Architecture
Matching has two tiers. Tier 1 is dense embeddings: Ollama nomic-embed-text (768 dimensions) or OpenAI text-embedding-3-small (1536 dimensions), compared with cosine similarity. Tier 2 is the local in-memory TF-IDF vector space model in recruiter_workflow/services/embedding_service.py, with normalised term frequency, smoothed inverse document frequency, TF-IDF weighting and cosine similarity. The formulas are given in Chapter 6. The funnel applies the 0.65 threshold after normalising the score to 0.0–1.0.

```mermaid
flowchart TD
    Start[Candidate Evaluation Requested] --> TryTier1{Invoke Primary Tier-1 Engine:\nDense Embeddings Service}
    
    TryTier1 -->|Connection Success| DenseVec["Generate Dense Embedding Vectors\n(Ollama nomic-embed-text 768d / OpenAI 1536d)"]
    DenseVec --> CosSim1["Compute Cosine Similarity:\nSim(E_JD, E_CV) = (E_JD · E_CV) / (||E_JD|| · ||E_CV||)"]
    CosSim1 --> NormScore["Normalize Score to 0.0 - 1.0 (Fit %)"]

    TryTier1 -->|Rate Limit / Timeout / No API Key| FallbackCatch["Transparent Exception Catch\n(Failover Latency: 4.20 ms)"]
    FallbackCatch --> Tier2["Activate Tier-2 Fallback Engine:\nIn-Memory TF-IDF Vector Space Model"]
    Tier2 --> CosSim2["Compute Lexical Cosine Similarity\n(Sustains 6,012 comparisons/sec)"]
    CosSim2 --> NormScore

    NormScore --> PersistScore[Commit similarity_score to PostgreSQL DB]
    PersistScore --> FunnelCheck{similarity_score >= 0.65?}

    FunnelCheck -->|Yes - Shortlisted Candidates| LLMDeep["Trigger LLM Generative Synthesis\n• Qualitative Executive Summary\n• Algorithmic Fit Explanation\n• 5 Tailored Technical Interview Questions"]
    FunnelCheck -->|No - Sub-Threshold Candidates| SubThreshold["Mark Status: New / Screened Out\nGenerate Direct Polite Rejection Draft"]
```
<center><strong>Figure 4.5: Semantic matching and candidate comparison — two-tier embedding / TF-IDF funnel with 0.65 threshold</strong></center>

---

### 4.8 Candidate Scoring and Ranking Architecture
The Candidate table is the junction between a Resume and a JobDescription. It stores similarity_score (float, indexed), status, notes, ai_summary, match_explanation, email_status, calendar_event_id and meeting_link, plus timestamps. Ranking is a batch operation: for a JD, every linked candidate is scored, scores are batch-committed through SQLAlchemy, and the list is returned sorted by score. The recruiter sees not just a number but the summary, explanation and questions that justify it.

```mermaid
flowchart TD
    subgraph JunctionModel ["Candidate Relational Junction Entity"]
        R_ID["Resume (Candidate Credentials)"]
        JD_ID["Job Description (Requisition Rubric)"]
        C_Entity["Candidate Entity\n• similarity_score (Float, Indexed)\n• status (Lifecycle Enum)\n• ai_summary (Generative Text)\n• match_explanation (Evidence Reasoning)"]
        R_ID & JD_ID --> C_Entity
    end

    subgraph BatchRankingEngine ["Batch Scoring & Sorting Engine"]
        BatchCalc["Execute Bulk Vector Similarity Matrix"]
        SQLCommit["SQLAlchemy Bulk Session Commit"]
        RankSort["Order Candidates Descending by similarity_score"]
        BatchCalc --> SQLCommit --> RankSort
    end

    subgraph AgenticExplainability ["Autonomous Agent Explainability Suite"]
        ScorePill["Visual Score Pill (e.g. 87.7% High Fit)"]
        Summary["LLM Qualitative Executive Career Summary"]
        Rationale["Detailed Skill Gap & Evidence Justification"]
        Questions["5 Tailored Technical Interview Questions"]
    end

    C_Entity --> BatchRankingEngine
    RankSort --> AgenticExplainability
```
<center><strong>Figure 4.6: Candidate scoring, ranking and explainability — score, summary, explanation and interview questions</strong></center>

---

### 4.9 Automated Report Generation Architecture
There is no separate reporting subsystem; the audit trail is the database. Every stage change, email status and meeting is persisted, so a candidate's history can be reconstructed from the Candidate, RecruitmentStage and Meeting tables. The agent returns structured evaluation tables, and batch actions return counts of updated candidates, so reporting is verifiable rather than narrative.

---

# CHAPTER - 5
# MODULE DESCRIPTION AND FUNCTIONAL WORKFLOW

### 5.1 Resume Upload and Validation Module
Accepts multipart PDF/DOCX uploads with a JD id. Validates extension and size, computes the SHA-256 hash of the raw bytes and rejects duplicates before insertion. Saves the binary to the uploads volume and enqueues parsing. Returns the parsed identity and text length. Deleting a resume removes the record and the file.

### 5.2 Resume Parsing and Information Extraction Module
Implements the pipeline in Chapter 4: text extraction, normalisation, regex heuristics for email and phone, header name extraction, and section chunking for education, experience and skills. Output is a structured Resume row with raw_text preserved for audit and re-scoring.

### 5.3 Automated Data Preprocessing Module
In this platform, preprocessing is document preprocessing, not tabular preprocessing: whitespace normalisation, section-boundary detection, skill-tag normalisation (comma-delimited, lower-cased for matching, original case preserved for display), and JD skill expansion into synonyms. The raw document text is always kept, so preprocessing can be re-run without re-uploading.

### 5.4 Exploratory Data Analysis Module
There is no generic tabular EDA module in this platform. The analogous capability is candidate exploration: filtering candidates by JD, sorting by similarity, inspecting the distribution of scores across a requisition, and opening a candidate profile modal to examine the evidence behind a score. This keeps the module list honest to the actual system rather than importing a different project's EDA chapter.

### 5.5 Semantic Matching and Skill Evaluation Module
Implements TF-IDF and dense embedding similarity, the two-tier fallback, JD skill expansion and the 0.65 funnel. On failure of the primary embedding service — rate limit, timeout or missing API key — the exception is caught transparently and the local TF-IDF engine produces the score. Failover latency measured at 4.20 ms. The module persists scores and triggers LLM synthesis only for the shortlist.

### 5.6 Skill Gap and Evidence Checking Module
Skill-gap reasoning is surfaced through the match explanation and the LLM summary: which required skills are evidenced in the resume, which are missing, and which are present under a synonym. The five tailored interview questions are generated from the same evidence, so a recruiter can probe exactly the gaps the system claims to have found, rather than trusting a bare score.

### 5.7 Candidate Visualisation Module
Presents ranked candidate tables, candidate profile modals, the calendar grid with day-slot stacking and colour coding, and the day breakdown panel with scheduled interviews, times, avatars and video links. The design system keeps these views calm and dense: one screen per decision, with the evidence one click away.

### 5.8 Screening Results and CSV Export Module
Screening results are presented in the Candidates view and through the REST APIs. Batch decisions let a recruiter accept or reject many candidates at once, with notification delivery triggered automatically. In this phase, export is via the API and the persisted database rather than a separate CSV report generator; CSV export of ranked results is listed as a near-term enhancement in Chapter 8 so the report does not claim a feature the code does not ship.

### 5.9 Integration of All Functional Modules
All modules share the same Candidate record. Upload creates a Resume; ranking creates/updates a Candidate; the agent reads and writes Candidates through typed tools; email updates email_status; calendar writes calendar_event_id and meeting_link and creates a Meeting; stages record every transition in RecruitmentStage. Because every module writes to the same relational model, no module can silently diverge from the others — the database is the integration.

```mermaid
erDiagram
    JOB_DESCRIPTION ||--o{ CANDIDATE : "targets/receives"
    RESUME ||--o| CANDIDATE : "evaluated_as"
    CANDIDATE ||--o{ RECRUITMENT_STAGE : "progresses_through"
    CANDIDATE ||--o{ MEETING : "scheduled_for"

    JOB_DESCRIPTION {
        int id PK
        string title
        string department
        text description
        text required_skills
        datetime created_at
        datetime updated_at
    }

    RESUME {
        int id PK
        string file_name
        string file_path
        string file_hash UK
        string candidate_name
        string email
        string phone
        text raw_text
        text education
        text experience
        text skills
        datetime created_at
    }

    CANDIDATE {
        int id PK
        int resume_id FK
        int jd_id FK
        float similarity_score
        string status
        text notes
        text ai_summary
        text match_explanation
        string email_status
        string calendar_event_id
        string meeting_link
        datetime created_at
        datetime updated_at
    }

    RECRUITMENT_STAGE {
        int id PK
        int candidate_id FK
        string stage_name
        string status
        datetime scheduled_date
        text feedback
        datetime created_at
        datetime updated_at
    }

    MEETING {
        int id PK
        int candidate_id FK
        string title
        datetime scheduled_at
        int duration_minutes
        string meeting_link
        text notes
        datetime created_at
        datetime updated_at
    }
```
<center><strong>Figure 5.1: Relational Data Model and Entity Relationship Diagram (ERD)</strong></center>

---

# CHAPTER - 6
# IMPLEMENTATION AND TECHNOLOGIES USED

### 6.1 Development Environment
Development uses Python 3.11, a virtual environment, pip and requirements.txt, and Docker Compose for the full stack (PostgreSQL, Redis, Django web, Celery worker). The repository is organised as recruiter_project (Django settings and Celery app), recruiter_workflow (SQLAlchemy models, services and agent), recruiter_workflow_django (Django views and URLs), static (frontend), tests, seed_and_cleanup.py (benchmark seed: 11 JDs, 77 resumes, 228 candidate records), Dockerfile, docker-compose.yml, env.example and manage.py.

### 6.2 Frontend Implementation
Vanilla JavaScript (ES modules), CSS variables and custom components as described in Chapter 4. No React/Vue build step. The frontend calls the REST APIs, renders ranked tables and modals, manages the auto-hide sidebar and custom dropdowns, and navigates between Job Descriptions, Candidates, Calendar and Agent views while preserving filter state.

### 6.3 Backend and API Implementation
Django 5.x serves the REST APIs. The complete endpoint list is in Appendix B. Key behaviours: POST /api/resumes/ returns 200 with id, candidate_name, email and text_length; POST /api/candidates/rank/{jd_id} computes rankings; POST /api/candidates/batch-decision applies bulk accept/reject and sends emails; POST /api/agent/chat/ and POST /api/agent/execute run the agent; GET /health reports service status. Heavy endpoints return 202 with a task id and complete via Celery.

### 6.4 Resume Processing Implementation
Implemented in recruiter_workflow/services/parser_service.py with pypdf and python-docx. Measured parsing latency: 56.70 ms average for DOCX and 82.40 ms for PDF across 77 indexed multi-page documents. Duplicate detection uses SHA-256 before insertion. Short-text documents are flagged rather than scored silently.

### 6.5 AI and Machine Learning Implementation
TF-IDF is implemented in recruiter_workflow/services/embedding_service.py. Given token t and document d in collection D: normalised term frequency TF(t,d) = f(t,d) / sum of f(t',d); smoothed inverse document frequency IDF(t,D) = ln(1 + |D| / (1 + |{d in D: t in d}|)); weight W(t,d) = TF * IDF; cosine similarity Sim(V_JD, V_CV) = (V_JD . V_CV) / (||V_JD|| * ||V_CV||). Dense similarity uses the same cosine formula on embedding vectors E_JD and E_CV from Ollama (768-d) or OpenAI (1536-d). The two-tier funnel, JD expansion and 0.65 threshold are implemented in the matching service and agent tools.

### 6.6 Candidate Evaluation and Explainability
Explainability is implemented, not asserted. The candidate record stores ai_summary and match_explanation. The agent's tools are typed and auditable: get_job_descriptions, rank_candidates_for_jd, shortlist_candidates, generate_candidate_summary, generate_interview_questions and draft_candidate_email. The agent orchestrator (recruiter_workflow/services/agent_service.py, execute_agent) loops: formulate system prompt plus tool signatures plus goal, receive an action plan from Gemini / LLaMA, invoke a tool, observe the database result, and ask the LLM for the next action until it returns a final synthesis with a structured table and confirmation.

### 6.7 Result Visualisation and Export Implementation
Visualisation is client-side rendering of API JSON: ranked tables, profile modals, calendar grid and day breakdown. Charts are not generated as images in this phase; the ranked table and calendar are the primary visualisations. Results are exportable through the APIs and the persisted database.

### 6.8 Application Deployment and Execution
Docker Compose brings up four services: db (PostgreSQL 15, named volume postgres_data), redis (Redis 7 Alpine), web (Django via Gunicorn on port 8000) and celery (worker). On AWS EC2 (Ubuntu 22.04 LTS) an Application Load Balancer / Nginx fronts the web service and a persistent EBS volume backs the database. Local run: docker-compose up --build, then open http://localhost:8000; or locally with python -m venv, pip install -r requirements.txt, cp env.example .env, python seed_and_cleanup.py, python manage.py runserver 0.0.0.0:8000, and celery -A recruiter_project worker -l info in a second terminal.

**Table 6.1: Commands for installing, running and testing**

| Command | Purpose |
| :--- | :--- |
| docker-compose up --build | Bring up PostgreSQL, Redis, Django web and Celery worker |
| python -m venv venv | Create virtual environment |
| pip install -r requirements.txt | Install dependencies |
| cp env.example .env | Configure environment |
| python seed_and_cleanup.py | Seed benchmark data (11 JDs, 77 resumes, 228 candidate records) |
| python manage.py runserver 0.0.0.0:8000 | Start Django web server |
| celery -A recruiter_project worker -l info | Start Celery background worker |
| python -m pytest tests/ -v | Run test suite |

---

# CHAPTER - 7
# TESTING, RESULTS AND PERFORMANCE ANALYSIS

### 7.1 Testing Strategy
Testing covers endpoints, fallback mechanisms, parsers and database operations. The suite is run with python -m pytest tests/ -v. The strategy is: unit-test each service in isolation (parser, TF-IDF, pooling, email templates), integration-test the Django API plus Celery plus database path, and verify the fallback by simulating embedding-service failure (rate limit / timeout / missing key) and asserting that a TF-IDF score is still produced.

### 7.2 Unit Testing
Parser unit tests assert that PDF and DOCX fixtures yield the expected name, email, phone and sections, and that unsupported extensions are rejected. TF-IDF unit tests assert known similarities on small hand-computed corpora, including the synonym case where TF-IDF alone scores low. Hash tests assert that re-uploading the same bytes is detected as a duplicate. Pooling tests assert that a dead connection is recycled via pool_pre_ping rather than surfacing an OperationalError.

### 7.3 Integration Testing
Integration tests exercise the full path: upload a resume via the API, assert a Resume row and a Candidate row exist, trigger ranking for a JD, assert scores are persisted and sorted, run the agent to shortlist, assert stage rows are created, and assert that batch decisions update statuses and trigger email tasks. Calendar tests assert clash detection and meeting-link generation.

### 7.4 Machine Learning Model Evaluation
There is no supervised classifier to evaluate with accuracy / precision / recall on labelled hires, and this report does not invent such metrics. Evaluation is of the ranking system: correctness of the similarity formulas on hand-computed cases, the funnel's behaviour at the 0.65 threshold, and the fallback's availability. The benchmark corpus is the seeded data: 11 job descriptions, 77 resumes and 228 candidate records, which is the corpus used for all throughput numbers below.

### 7.5 Performance and Memory Analysis
Benchmarks were measured with scratch/benchmark.py on the seeded corpus. Results are summarised in the table below. The headline result is that the local TF-IDF engine sustains over 6,000 comparisons per second, so the bulk pass over a requisition finishes in seconds, while the LLM is reserved for the shortlist.

**Table 7.1: Measured performance on the seeded benchmark corpus**

| Metric | Measured value | Notes |
| :--- | :--- | :--- |
| Local TF-IDF matching throughput | 6,012 comparisons / second | In-memory vector batches |
| Average TF-IDF latency | 0.167 ms per match | Single candidate-to-JD comparison |
| Document parsing latency (DOCX) | 56.70 ms | Average over 77 indexed documents |
| Document parsing latency (PDF) | 82.40 ms | Average over complex multi-page resumes |
| Database resumes bulk fetch (77 rows) | 3.85 ms | Indexed query via SQLAlchemy Session |
| SQL join + meeting aggregation | 2.40 ms | Eager-loaded (joinedload) multi-table query |
| Two-tier failover latency | 4.20 ms | Time to detect API timeout and fall back to TF-IDF |

### 7.6 Results and Output Discussion
The results validate the architecture's central bet: the cheap tier is fast enough to be the bulk filter, and the expensive tier is good enough to justify its cost on the shortlist. A requisition of 1,000 resumes can be ranked in seconds by TF-IDF/embeddings, the top candidates receive LLM summaries and questions, and the recruiter decides from evidence rather than from a keyword count. The funnel also bounds cost: LLM spend grows with the shortlist, not with the applicant pool.

### 7.7 Screenshots of the Application
Figure 7.1 shows the application as submitted. The Open Roles view (a) holds the requisitions the agent works against; Candidates (b) is the ranked shortlist the recruiter acts on; the Resume Repository (c) is where CVs enter the system and are parsed; and the Agent Console (d) is where the recruiter drives the whole workflow in natural language.

![Figure 7.1(a): Open Roles View](file:///c:/Users/preethis/Projects/Recruiter%20Worflow%20Fragmentation/static/screenshots/roles_view.png)  
**Figure 7.1(a): Open Roles (Job Descriptions) — requisition cards with department, work mode, required-skill chips, candidate counts and strong-fit counts, with Pipeline, upload and delete actions.**

![Figure 7.1(b): Candidates View](file:///c:/Users/preethis/Projects/Recruiter%20Worflow%20Fragmentation/static/screenshots/candidates_view.png)  
**Figure 7.1(b): Candidates — ranked by match score, with target role, status, contact, and Profile / shortlist / delete actions; bulk Select High Fit and Confirm & Send Emails controls.**

![Figure 7.1(c): Resume Repository View](file:///c:/Users/preethis/Projects/Recruiter%20Worflow%20Fragmentation/static/screenshots/resumes_view.png)  
**Figure 7.1(c): Resume Repository — drag-and-drop CV upload (PDF / DOCX) with target-role selection, parsed candidate list, upload dates and View CV actions.**

![Figure 7.1(d): AI Agent Console](file:///c:/Users/preethis/Projects/Recruiter%20Worflow%20Fragmentation/static/screenshots/agent_console.png)  
**Figure 7.1(d): AI Agent Console — natural-language instruction input with quick-action chips; the agent runs the recruitment workflow (hire, rank, draft email) from plain English.**

### 7.8 Limitations of the Proposed System
• Scanned / image-only PDFs have no text layer; they are flagged, not parsed — no OCR is claimed in this phase.  
• Dense matching depends on an embedding service; when it fails the system falls back to TF-IDF, which cannot resolve synonyms.  
• LLM summaries and questions can contain errors; they are decision support, not ground truth, and need recruiter review.  
• The system does not remove hiring bias; it removes one source (exact-keyword rejection) and makes the decision auditable.  
• File storage is local / volume-based in this phase; S3 with pre-signed URLs is future work.  
• Real-time updates use HTTP polling / refresh in this phase; WebSocket push is future work.  

---

# CHAPTER - 8
# CONCLUSION AND FUTURE ENHANCEMENTS

### 8.1 Conclusion
The Unified Agentic AI Recruitment Platform replaces five fragmented tools with one coherent pipeline: Django as the web gateway, SQLAlchemy over PostgreSQL as the data engine, Celery and Redis for background work, TF-IDF plus dense embeddings for ranking with automatic fallback, and Gemini / Ollama LLaMA for an autonomous agent that ranks, shortlists, summarises, questions and drafts. Measured performance — 6,012 TF-IDF comparisons per second, 56.70 ms DOCX parsing, 82.40 ms PDF parsing, 4.20 ms failover — shows that the architecture meets its goal: fast enough for bulk screening, resilient enough for production, and explainable enough for a recruiter to trust and audit.

### 8.2 Project Contributions
• A decoupled architecture pattern: Django gateway plus framework-agnostic SQLAlchemy data engine with pool_pre_ping pooling for long-running workers.  
• A two-tier matching funnel with JD skill expansion and a 0.65 threshold, so semantic matching is both accurate and resilient.  
• An autonomous agent that operates only through typed tools over the real database, returning structured, auditable results.  
• A unified recruiter workflow: ranking, lifecycle, email and calendar sharing one candidate record.  
• An empirical benchmark on a seeded corpus (11 JDs, 77 resumes, 228 candidate records) that quantifies throughput, latency and failover.  

### 8.3 Future Enhancements
• Native PostgreSQL vector search (pgvector): replace in-memory vector loops with vector columns indexed via HNSW, scaling to millions of rows at sub-10 ms.  
• Layout-aware vision parsing (OCR / LayoutLM): reconstruct multi-column designer resumes where sequential extraction fails.  
• Cloud object storage with pre-signed URLs (AWS S3): upload directly from browser to S3, decoupling storage from the EC2 host.  
• Real-time push notifications (WebSockets / Django Channels): instant progress as parsing and LLM summaries complete.  
• CSV export of ranked screening results and screening reports, as a first-class export module.  
• Fairness and masking audit: personal-information masking during initial screening and bias auditing of shortlist outcomes.  

---

## References
[1] Recruiter Workflow Fragmentation — GitHub repository, Preethis-23. https://github.com/Preethis-23/Recruiter-Workflow-Fragmentation  
[2] Django documentation — Django 5.x, web framework, CSRF and sessions. https://docs.djangoproject.com/  
[3] SQLAlchemy documentation — SQLAlchemy 2.0, QueuePool and pool_pre_ping. https://docs.sqlalchemy.org/  
[4] Celery documentation — Celery 5.x distributed task queue. https://docs.celeryq.dev/  
[5] Redis documentation — Redis 7. https://redis.io/docs/  
[6] PostgreSQL documentation — PostgreSQL 15. https://www.postgresql.org/docs/  
[7] Docker documentation — Docker and Docker Compose. https://docs.docker.com/  
[8] Google Gemini documentation — Gemini models and API. https://ai.google.dev/  
[9] Ollama documentation — Local LLM and embedding models. https://ollama.com/  
[10] pypdf documentation — PDF text extraction. https://pypdf.readthedocs.io/  
[11] python-docx documentation — DOCX parsing. https://python-docx.readthedocs.io/  
[12] Salton, G., Wong, A. and Yang, C. S. — A vector space model for automatic indexing. Communications of the ACM, 1975. (TF-IDF / vector-space foundation)  

---

## Appendix A – Sample Dataset
The benchmark seed data created by seed_and_cleanup.py comprises 11 job descriptions, 77 resumes and 228 candidate records. The schema for the sample is the production schema in Chapter 4.

**Table A.1: Database schema — key tables and fields**

| Table | Key fields |
| :--- | :--- |
| job_descriptions | id, title, department, description, required_skills, created_at, updated_at |
| resumes | id, file_name, file_path, file_hash (SHA-256, unique), candidate_name, email, phone, raw_text, education, experience, skills |
| candidates | id, resume_id, jd_id, similarity_score, status, notes, ai_summary, match_explanation, email_status, calendar_event_id, meeting_link |
| recruitment_stages | id, candidate_id, stage_name, status, scheduled_date, feedback |
| meetings | id, candidate_id, title, scheduled_at, duration_minutes, meeting_link, notes |

Example job description: Lead Cloud Architect, Cloud & Infrastructure, required skills: Python, AWS, Terraform, Docker, Kubernetes (expanded at registration to include BigQuery, GKE, Vertex AI and related synonyms). Example candidate flow: resume uploaded, parsed, ranked against the JD, shortlisted at similarity >= 0.65, summary and five questions generated, interview booked, email sent.

---

## Appendix B – API Endpoint Documentation
All endpoints are hosted by Django at /api/ and return JSON. Heavy endpoints return HTTP 202 with a task id.

**Table B.1: REST API endpoints**

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| GET | /health | Health check and service status |
| GET / POST | /api/jds/ | List or create job descriptions |
| DELETE | /api/jds/\<id\>/ | Delete role and cascade linked candidates |
| GET | /api/resumes/ | List all parsed resumes |
| POST | /api/resumes/ (multipart: file, jd_id) | Upload, hash, parse and link resume |
| DELETE | /api/resumes/\<id\>/ | Remove resume record and file |
| GET | /api/candidates/?jd_id=\<id\> | Query candidates ranked by similarity |
| POST | /api/candidates/ | Manually link resume to job requisition |
| PUT | /api/candidates/\<id\>/ | Update candidate pipeline stage / notes |
| POST | /api/candidates/rank/{jd_id} | Calculate similarity rankings for a job |
| POST | /api/candidates/\<id\>/summary/ | Trigger LLM candidate executive summary |
| POST | /api/candidates/\<id\>/questions/ | Generate five tailored technical questions (also /api/interview/questions/{id}) |
| POST | /api/candidates/batch-action/ (also /api/candidates/batch-decision) | Bulk status update / batch accept-reject and send emails |
| GET / POST | /api/meetings/ | Fetch or book interview slots with virtual room link |
| POST | /api/email/send | Send candidate outreach email |
| POST | /api/agent/chat/ (also /api/agent/execute) | Natural-language recruiter agent console |

---

## Appendix C – Test Cases and Results

**Table C.1: Representative test cases and results**

| ID | Test | Verifies | Result |
| :---: | :--- | :--- | :---: |
| T01 | Parser: PDF fixture | Name, email, phone and sections extracted | Pass (expected) |
| T02 | Parser: DOCX fixture | Paragraph structure preserved, sections chunked | Pass (expected) |
| T03 | Parser: unsupported extension | HTTP 400 rejected | Pass (expected) |
| T04 | Hash: duplicate upload | SHA-256 duplicate detected before insertion | Pass (expected) |
| T05 | TF-IDF: hand-computed corpus | Cosine similarity matches hand calculation | Pass (expected) |
| T06 | Fallback: embedding timeout simulated | TF-IDF score still produced, failover ~4.20 ms | Pass (expected) |
| T07 | Ranking: 0.65 funnel | Candidates >= 0.65 shortlisted, below rejected/drafted | Pass (expected) |
| T08 | Agent: rank + shortlist instruction | Tools invoked in order, stage rows created | Pass (expected) |
| T09 | Calendar: overlapping meeting | Clash detected via interval overlap formula | Pass (expected) |
| T10 | Batch decision | Multiple candidates updated, emails enqueued | Pass (expected) |

Run the suite with: `python -m pytest tests/ -v`. The table above is the expected-result specification for the suite in the repository; re-run it on the final code before submission and replace any expected result with the observed result if it differs.

---

## Appendix D – Installation and Execution Guide

### D.1 Prerequisites
Python 3.11, Docker and Docker Compose (for the recommended path), or PostgreSQL 15 and Redis 7 for a local install. For cloud LLM/embeddings, a Gemini / OpenAI API key; for local mode, Ollama with nomic-embed-text and LLaMA models.

### D.2 Installation
Clone https://github.com/Preethis-23/Recruiter-Workflow-Fragmentation, create a virtual environment, install requirements, and copy env.example to .env.

### D.3 Running the application
Recommended: `docker-compose up --build`, then open http://localhost:8000.  
Local: `python seed_and_cleanup.py`, `python manage.py runserver 0.0.0.0:8000`, and in a second terminal `celery -A recruiter_project worker -l info`.

### D.4 Running the tests
`python -m pytest tests/ -v`

### D.5 Notes and troubleshooting
If the embedding service is unavailable, the system falls back to TF-IDF automatically — check logs for the fallback notice rather than treating it as a crash. If a Celery worker loses its database connection during long LLM work, pool_pre_ping recycles it. If a scanned PDF yields almost no text, the document is flagged; use a digital PDF/DOCX instead.

---

## JOURNAL PROOF :
[To be attached before final submission — journal / conference proof, if applicable.]

