import os
from PIL import Image, ImageDraw, ImageFont

os.makedirs('diagrams', exist_ok=True)

# Fonts
font_title = ImageFont.truetype(r'C:\Windows\Fonts\segoeuib.ttf', 24)
font_subtitle = ImageFont.truetype(r'C:\Windows\Fonts\segoeui.ttf', 16)
font_header = ImageFont.truetype(r'C:\Windows\Fonts\segoeuib.ttf', 18)
font_subhead = ImageFont.truetype(r'C:\Windows\Fonts\segoeuib.ttf', 15)
font_body = ImageFont.truetype(r'C:\Windows\Fonts\segoeui.ttf', 14)
font_small = ImageFont.truetype(r'C:\Windows\Fonts\segoeui.ttf', 12)
font_bold_small = ImageFont.truetype(r'C:\Windows\Fonts\segoeuib.ttf', 13)

def draw_rounded_rect(draw, bbox, radius, fill, outline, width=1):
    draw.rounded_rectangle(bbox, radius=radius, fill=fill, outline=outline, width=width)

def draw_arrow(draw, start, end, color=(100, 116, 139), width=2, arrow_size=8):
    x1, y1 = start
    x2, y2 = end
    draw.line([start, end], fill=color, width=width)
    import math
    angle = math.atan2(y2 - y1, x2 - x1)
    x3 = x2 - arrow_size * math.cos(angle - math.pi / 6)
    y3 = y2 - arrow_size * math.sin(angle - math.pi / 6)
    x4 = x2 - arrow_size * math.cos(angle + math.pi / 6)
    y4 = y2 - arrow_size * math.sin(angle + math.pi / 6)
    draw.polygon([(x2, y2), (x3, y3), (x4, y4)], fill=color)

# ==============================================================================
# Diagram 4.1: Overall System Architecture
# ==============================================================================
def make_fig_4_1():
    w, h = 1200, 850
    im = Image.new('RGB', (w, h), (255, 255, 255))
    d = ImageDraw.Draw(im)

    # Canvas border
    d.rectangle([(0, 0), (w-1, h-1)], outline=(226, 232, 240), width=2)
    # Header Banner
    d.rectangle([(0, 0), (w, 65)], fill=(15, 23, 42))
    d.text((30, 20), "Figure 4.1: Overall System Architecture — Multi-Tier Reactive Platform", fill=(255, 255, 255), font=font_title)

    # Presentation Tier
    draw_rounded_rect(d, (50, 95, 1150, 205), 10, (248, 250, 252), (203, 213, 225), 2)
    d.text((70, 105), "CLIENT LAYER (Presentation Tier)", fill=(15, 23, 42), font=font_header)
    
    # Sub-boxes in Client
    boxes_client = [
        ("Dashboard (Roles Grid)", "Requisitions & Skill Filters", (80, 140, 310, 190)),
        ("Candidate Pipeline", "Fit % Badges & Multi-stage Review", (330, 140, 580, 190)),
        ("Resume Repository", "Drag & Drop PDF/DOCX Parser", (600, 140, 850, 190)),
        ("AI Agent Console", "Natural Language Recruitment Bot", (870, 140, 1120, 190))
    ]
    for title, sub, bbox in boxes_client:
        draw_rounded_rect(d, bbox, 6, (255, 255, 255), (148, 163, 184), 1)
        d.text((bbox[0]+12, bbox[1]+8), title, fill=(30, 41, 59), font=font_bold_small)
        d.text((bbox[0]+12, bbox[1]+28), sub, fill=(100, 116, 139), font=font_small)

    # Arrow Down
    draw_arrow(d, (600, 205), (600, 245), color=(51, 65, 85), width=3)
    d.text((615, 215), "HTTP REST / JSON (JWT / CSRF)", fill=(71, 85, 105), font=font_small)

    # Web Gateway Tier
    draw_rounded_rect(d, (50, 245, 1150, 345), 10, (239, 246, 255), (191, 219, 254), 2)
    d.text((70, 255), "WEB GATEWAY TIER (Django 5.x + WSGI / Gunicorn)", fill=(30, 58, 138), font=font_header)
    boxes_gw = [
        ("URL Dispatcher & REST API", "/api/jds/, /api/candidates/, /api/agent/", (80, 285, 410, 335)),
        ("Security & CSRF Protection", "Session Validation, Input Sanitization", (430, 285, 760, 335)),
        ("Async Dispatcher", "Enqueues Background Tasks to Broker", (780, 285, 1120, 335))
    ]
    for title, sub, bbox in boxes_gw:
        draw_rounded_rect(d, bbox, 6, (255, 255, 255), (147, 197, 253), 1)
        d.text((bbox[0]+12, bbox[1]+8), title, fill=(30, 58, 138), font=font_bold_small)
        d.text((bbox[0]+12, bbox[1]+28), sub, fill=(100, 116, 139), font=font_small)

    # Flow arrows from Gateway to Broker and DB
    draw_arrow(d, (300, 345), (300, 385), color=(51, 65, 85), width=3)
    d.text((315, 355), "Session Read / Write", fill=(71, 85, 105), font=font_small)
    draw_arrow(d, (900, 345), (900, 385), color=(51, 65, 85), width=3)
    d.text((915, 355), "Enqueue Heavy Tasks", fill=(71, 85, 105), font=font_small)

    # Mid Tier: Redis Broker & Background Workers
    draw_rounded_rect(d, (50, 385, 570, 510), 10, (254, 242, 242), (254, 202, 202), 2)
    d.text((70, 395), "MESSAGE BROKER (Redis 7 In-Memory)", fill=(153, 27, 27), font=font_header)
    d.text((70, 425), "• Task Queues: Celery parsing_queue, ranking_queue", fill=(69, 10, 10), font=font_body)
    d.text((70, 450), "• Ephemeral Result Backend & Task Status Store", fill=(69, 10, 10), font=font_body)
    d.text((70, 475), "• Distributed Lock & Worker Health Telemetry", fill=(69, 10, 10), font=font_body)

    draw_rounded_rect(d, (620, 385, 1150, 510), 10, (240, 253, 244), (187, 247, 208), 2)
    d.text((640, 395), "BACKGROUND WORKER CLUSTER (Celery 5.x)", fill=(22, 101, 52), font=font_header)
    d.text((640, 425), "• Worker 1: PDF/DOCX Parsing & Heuristic Regex Extraction", fill=(20, 83, 45), font=font_body)
    d.text((640, 450), "• Worker 2: High-throughput Vector Ranking (6,012 matches/s)", fill=(20, 83, 45), font=font_body)
    d.text((640, 475), "• Worker 3: Autonomous LLM Synthesis & SMTP Email Dispatch", fill=(20, 83, 45), font=font_body)

    draw_arrow(d, (570, 450), (620, 450), color=(185, 28, 28), width=3)

    # Bottom Tier: AI Platform and Data Persistence
    draw_arrow(d, (885, 510), (885, 550), color=(51, 65, 85), width=3)
    draw_arrow(d, (310, 510), (310, 550), color=(51, 65, 85), width=3)

    draw_rounded_rect(d, (50, 550, 570, 810), 10, (250, 245, 255), (233, 213, 255), 2)
    d.text((70, 565), "AI & SEMANTIC MATCHING PLATFORM", fill=(107, 33, 168), font=font_header)
    boxes_ai = [
        ("Tier-1: Dense Vector Embeddings", "Ollama nomic-embed-text (768d) / OpenAI (1536d)", (80, 605, 540, 660)),
        ("Tier-2: Local TF-IDF Vector Space", "In-memory Cosine Similarity (0.167ms, 4.2ms Failover)", (80, 675, 540, 730)),
        ("LLM Orchestration Layer", "Google Gemini 1.5 Pro / Ollama LLaMA 3.2 (Typed Tools)", (80, 745, 540, 800))
    ]
    for title, sub, bbox in boxes_ai:
        draw_rounded_rect(d, bbox, 6, (255, 255, 255), (216, 180, 254), 1)
        d.text((bbox[0]+12, bbox[1]+8), title, fill=(107, 33, 168), font=font_bold_small)
        d.text((bbox[0]+12, bbox[1]+28), sub, fill=(100, 116, 139), font=font_small)

    draw_rounded_rect(d, (620, 550, 1150, 810), 10, (254, 243, 199), (253, 230, 138), 2)
    d.text((640, 565), "DATA PERSISTENCE TIER", fill=(146, 64, 14), font=font_header)
    boxes_db = [
        ("SQLAlchemy 2.0 ORM Engine", "Client QueuePool (10 Conns, 20 Overflow, pool_pre_ping)", (640, 605, 1120, 660)),
        ("PostgreSQL 15 Production Database", "Normalized Tables: JDs, Resumes, Candidates, Stages, Meetings", (640, 675, 1120, 730)),
        ("File Storage Volume", "Encrypted Document Storage with SHA-256 Deduplication", (640, 745, 1120, 800))
    ]
    for title, sub, bbox in boxes_db:
        draw_rounded_rect(d, bbox, 6, (255, 255, 255), (252, 211, 77), 1)
        d.text((bbox[0]+12, bbox[1]+8), title, fill=(146, 64, 14), font=font_bold_small)
        d.text((bbox[0]+12, bbox[1]+28), sub, fill=(100, 116, 139), font=font_small)

    draw_arrow(d, (570, 680), (620, 680), color=(100, 116, 139), width=2)
    im.save('diagrams/fig_4_1_overall_architecture.png', quality=95)

# ==============================================================================
# Diagram 4.2: Frontend Architecture & User Interaction Flow
# ==============================================================================
def make_fig_4_2():
    w, h = 1100, 720
    im = Image.new('RGB', (w, h), (255, 255, 255))
    d = ImageDraw.Draw(im)

    d.rectangle([(0, 0), (w-1, h-1)], outline=(226, 232, 240), width=2)
    d.rectangle([(0, 0), (w, 65)], fill=(15, 23, 42))
    d.text((30, 20), "Figure 4.2: Frontend Architecture — Component & View Interaction", fill=(255, 255, 255), font=font_title)

    # Shell
    draw_rounded_rect(d, (40, 90, 320, 680), 8, (248, 250, 252), (203, 213, 225), 2)
    d.text((55, 105), "APPLICATION SHELL", fill=(15, 23, 42), font=font_header)
    d.text((55, 135), "Auto-Hide Sidebar Navigation", fill=(51, 65, 85), font=font_subhead)
    nav_items = [
        "1. Open Roles (JDs)",
        "2. Resume Repository",
        "3. Candidates Pipeline",
        "4. Interview Calendar",
        "5. AI Agent Console"
    ]
    y = 165
    for item in nav_items:
        draw_rounded_rect(d, (60, y, 300, y+35), 5, (255, 255, 255), (203, 213, 225), 1)
        d.text((75, y+8), item, fill=(30, 41, 59), font=font_bold_small)
        y += 45

    d.text((55, 410), "Interaction Sensitivities", fill=(51, 65, 85), font=font_subhead)
    d.text((60, 440), "• 24px Left Edge Sensor Dock", fill=(71, 85, 105), font=font_small)
    d.text((60, 465), "• Linear Neutral Palette (#FAFAF8)", fill=(71, 85, 105), font=font_small)
    d.text((60, 490), "• Zero Framework Dependency (Vanilla JS)", fill=(71, 85, 105), font=font_small)
    d.text((60, 515), "• Realtime Sanitization & Clamping", fill=(71, 85, 105), font=font_small)

    # Center: Synchronized Router
    draw_rounded_rect(d, (360, 90, 710, 680), 8, (239, 246, 255), (191, 219, 254), 2)
    d.text((380, 105), "SYNCHRONIZED VIEW ROUTER", fill=(30, 58, 138), font=font_header)
    
    views = [
        ("Job Descriptions View", "Requisitions, Required Skills, Pipeline Drill-down", (380, 150, 690, 230)),
        ("Resume Repository View", "Drag-and-Drop Zone, Parsed Credentials Table", (380, 250, 690, 330)),
        ("Candidate Pipeline View", "Ranked Fit Roster (>=75%, In Pipeline), Actions", (380, 350, 690, 430)),
        ("Calendar & Scheduling", "Clash-Aware Matrix, Virtual Meeting Link Creation", (380, 450, 690, 530)),
        ("AI Agent Console", "Natural Language Instruction Bar & Quick Chips", (380, 550, 690, 630))
    ]
    for title, desc, bbox in views:
        draw_rounded_rect(d, bbox, 6, (255, 255, 255), (147, 197, 253), 1)
        d.text((bbox[0]+15, bbox[1]+12), title, fill=(30, 58, 138), font=font_bold_small)
        d.text((bbox[0]+15, bbox[1]+35), desc, fill=(100, 116, 139), font=font_small)

    # Right: Candidate Modal System
    draw_rounded_rect(d, (740, 90, 1060, 680), 8, (240, 253, 244), (187, 247, 208), 2)
    d.text((760, 105), "CANDIDATE PROFILE MODAL", fill=(20, 83, 45), font=font_header)
    
    modal_parts = [
        ("Hero Identity Header", "Avatar, Candidate Name, Fit % Pill, Target Requisition, Action Buttons", (760, 150, 1040, 240)),
        ("Tab 1: Evaluation & Stage", "4-Pill Progression (Screening, Tech, HR, Offer), Scorecard Notes & Decision Status", (760, 260, 1040, 370)),
        ("Tab 2: AI Analysis & Questions", "Semantic Match Banner, AI Career Summary, 5 Tailored Technical Interview Questions", (760, 390, 1040, 500)),
        ("Tab 3: Outreach & Schedule", "Templated/Custom Email Dispatch, Virtual Interview Scheduling with Date/Time Picker", (760, 520, 1040, 630))
    ]
    for title, desc, bbox in modal_parts:
        draw_rounded_rect(d, bbox, 6, (255, 255, 255), (134, 239, 172), 1)
        d.text((bbox[0]+12, bbox[1]+10), title, fill=(20, 83, 45), font=font_bold_small)
        # Word wrap desc
        d.text((bbox[0]+12, bbox[1]+32), desc[:40], fill=(100, 116, 139), font=font_small)
        d.text((bbox[0]+12, bbox[1]+50), desc[40:80], fill=(100, 116, 139), font=font_small)
        if len(desc) > 80:
            d.text((bbox[0]+12, bbox[1]+68), desc[80:], fill=(100, 116, 139), font=font_small)

    # Connections
    draw_arrow(d, (300, 190), (380, 190), color=(100, 116, 139), width=2)
    draw_arrow(d, (300, 390), (380, 390), color=(100, 116, 139), width=2)
    draw_arrow(d, (690, 390), (740, 200), color=(16, 185, 129), width=2)

    im.save('diagrams/fig_4_2_frontend_architecture.png', quality=95)

# ==============================================================================
# Diagram 4.3: Resume Processing & Information Extraction Pipeline
# ==============================================================================
def make_fig_4_3():
    w, h = 1100, 760
    im = Image.new('RGB', (w, h), (255, 255, 255))
    d = ImageDraw.Draw(im)

    d.rectangle([(0, 0), (w-1, h-1)], outline=(226, 232, 240), width=2)
    d.rectangle([(0, 0), (w, 65)], fill=(15, 23, 42))
    d.text((30, 20), "Figure 4.3: Resume Processing & Information Extraction Pipeline", fill=(255, 255, 255), font=font_title)

    # Step 1: Upload
    draw_rounded_rect(d, (400, 90, 700, 145), 8, (241, 245, 249), (148, 163, 184), 2)
    d.text((430, 102), "Multipart File Upload (PDF / DOCX)", fill=(15, 23, 42), font=font_bold_small)
    d.text((460, 122), "Attached to Target JD Requisition", fill=(100, 116, 139), font=font_small)

    draw_arrow(d, (550, 145), (550, 175), color=(51, 65, 85), width=2)

    # Step 2: Format & Hash Check
    draw_rounded_rect(d, (360, 175, 740, 240), 8, (254, 242, 242), (252, 165, 165), 2)
    d.text((390, 187), "Cryptographic SHA-256 Hash Calculation", fill=(153, 27, 27), font=font_bold_small)
    d.text((385, 210), "Checks DB for Duplicate File; Rejects if Already Ingested", fill=(100, 116, 139), font=font_small)

    draw_arrow(d, (550, 240), (550, 275), color=(51, 65, 85), width=2)

    # Step 3: Stream Extraction Branch
    draw_rounded_rect(d, (150, 275, 450, 360), 8, (239, 246, 255), (147, 197, 253), 2)
    d.text((180, 290), "PDF Processing Engine", fill=(30, 58, 138), font=font_bold_small)
    d.text((180, 315), "• pypdf.PdfReader Stream", fill=(71, 85, 105), font=font_small)
    d.text((180, 335), "• Sequential Page Text Extraction", fill=(71, 85, 105), font=font_small)

    draw_rounded_rect(d, (650, 275, 950, 360), 8, (239, 246, 255), (147, 197, 253), 2)
    d.text((680, 290), "DOCX Processing Engine", fill=(30, 58, 138), font=font_bold_small)
    d.text((680, 315), "• python-docx Paragraph Parser", fill=(71, 85, 105), font=font_small)
    d.text((680, 335), "• Preserves Structural Paragraph XML", fill=(71, 85, 105), font=font_small)

    draw_arrow(d, (500, 240), (300, 275), color=(51, 65, 85), width=2)
    draw_arrow(d, (600, 240), (800, 275), color=(51, 65, 85), width=2)

    # Converge to Text Normalization
    draw_rounded_rect(d, (360, 395, 740, 455), 8, (248, 250, 252), (203, 213, 225), 2)
    d.text((395, 407), "Whitespace Normalization & Length Verification", fill=(15, 23, 42), font=font_bold_small)
    d.text((410, 428), "Flags Scanned / Image-Only PDFs (< 50 characters)", fill=(100, 116, 139), font=font_small)

    draw_arrow(d, (300, 360), (450, 395), color=(51, 65, 85), width=2)
    draw_arrow(d, (800, 360), (650, 395), color=(51, 65, 85), width=2)

    draw_arrow(d, (550, 455), (550, 490), color=(51, 65, 85), width=2)

    # Heuristic Regex Extraction Box
    draw_rounded_rect(d, (100, 490, 1000, 610), 10, (245, 243, 255), (221, 214, 254), 2)
    d.text((120, 505), "HEURISTIC EXTRACTION & SECTION CHUNKING ENGINE", fill=(107, 33, 168), font=font_header)
    
    heuristics = [
        ("Email Regex", "RFC 5322 pattern: [\\w.-]+@[\\w.-]+\\.\\w+", (120, 540, 310, 595)),
        ("Phone Regex", "International & domestic phone heuristics", (330, 540, 520, 595)),
        ("Name Header", "Upper block name heuristic extraction", (540, 540, 730, 595)),
        ("Section Chunker", "Regex boundary: Edu, Exp, Skills, Certs", (750, 540, 980, 595))
    ]
    for title, desc, bbox in heuristics:
        draw_rounded_rect(d, bbox, 6, (255, 255, 255), (196, 181, 253), 1)
        d.text((bbox[0]+10, bbox[1]+8), title, fill=(107, 33, 168), font=font_bold_small)
        d.text((bbox[0]+10, bbox[1]+28), desc[:26], fill=(100, 116, 139), font=font_small)

    draw_arrow(d, (550, 610), (550, 645), color=(51, 65, 85), width=2)

    # Final DB commit
    draw_rounded_rect(d, (320, 645, 780, 715), 8, (240, 253, 244), (134, 239, 172), 2)
    d.text((365, 660), "Hydrate & Persist SQLAlchemy 'Resume' Model", fill=(20, 83, 45), font=font_bold_small)
    d.text((380, 682), "Stores raw_text, education, experience, and contact fields in PostgreSQL", fill=(71, 85, 105), font=font_small)

    im.save('diagrams/fig_4_3_resume_processing.png', quality=95)

# ==============================================================================
# Diagram 4.4: Job Description Analysis & Conceptual Skill Expansion
# ==============================================================================
def make_fig_4_4():
    w, h = 1100, 560
    im = Image.new('RGB', (w, h), (255, 255, 255))
    d = ImageDraw.Draw(im)

    d.rectangle([(0, 0), (w-1, h-1)], outline=(226, 232, 240), width=2)
    d.rectangle([(0, 0), (w, 65)], fill=(15, 23, 42))
    d.text((30, 20), "Figure 4.4: Job Description Analysis & Conceptual Skill Expansion", fill=(255, 255, 255), font=font_title)

    # Requisition input
    draw_rounded_rect(d, (40, 110, 280, 480), 8, (248, 250, 252), (203, 213, 225), 2)
    d.text((60, 130), "REQUISITION INPUT", fill=(15, 23, 42), font=font_header)
    d.text((60, 170), "Job Title:", fill=(71, 85, 105), font=font_bold_small)
    d.text((60, 190), "Lead Cloud Architect", fill=(15, 23, 42), font=font_body)
    d.text((60, 230), "Required Skills String:", fill=(71, 85, 105), font=font_bold_small)
    d.text((60, 250), "\"Python, GCP, Kubernetes,", fill=(15, 23, 42), font=font_body)
    d.text((60, 275), "Docker, Terraform\"", fill=(15, 23, 42), font=font_body)
    d.text((60, 320), "Problem Solved:", fill=(185, 28, 28), font=font_bold_small)
    d.text((60, 345), "Lexical Mismatch Issue", fill=(185, 28, 28), font=font_body)
    d.text((60, 370), "Candidates citing tools", fill=(100, 116, 139), font=font_small)
    d.text((60, 390), "instead of umbrella terms", fill=(100, 116, 139), font=font_small)
    d.text((60, 410), "are not erroneously dropped.", fill=(100, 116, 139), font=font_small)

    draw_arrow(d, (280, 290), (340, 290), color=(51, 65, 85), width=3)

    # Expansion Engine
    draw_rounded_rect(d, (340, 110, 700, 480), 8, (239, 246, 255), (191, 219, 254), 2)
    d.text((360, 130), "CONCEPTUAL ONTOLOGY EXPANSION", fill=(30, 58, 138), font=font_header)
    
    expansions = [
        ("Base Skill: GCP", "Expanded Synonyms: BigQuery, Google Cloud Storage, Vertex AI, GKE, Cloud Functions", (360, 175, 680, 245)),
        ("Base Skill: Kubernetes", "Expanded Synonyms: K8s, Container Orchestration, Helm, Docker Swarm, Pods", (360, 260, 680, 330)),
        ("Base Skill: ML / AI", "Expanded Synonyms: PyTorch, TensorFlow, Scikit-Learn, Deep Learning, LLMs", (360, 345, 680, 415)),
        ("Base Skill: DevOps", "Expanded Synonyms: CI/CD, GitHub Actions, Terraform, Ansible, Jenkins", (360, 425, 680, 470))
    ]
    for base, syn, bbox in expansions:
        draw_rounded_rect(d, bbox, 6, (255, 255, 255), (147, 197, 253), 1)
        d.text((bbox[0]+12, bbox[1]+8), base, fill=(30, 58, 138), font=font_bold_small)
        d.text((bbox[0]+12, bbox[1]+28), syn[:42], fill=(100, 116, 139), font=font_small)
        if len(syn) > 42:
            d.text((bbox[0]+12, bbox[1]+44), syn[42:], fill=(100, 116, 139), font=font_small)

    draw_arrow(d, (700, 290), (760, 290), color=(51, 65, 85), width=3)

    # Output Vectors
    draw_rounded_rect(d, (760, 110, 1060, 480), 8, (240, 253, 244), (187, 247, 208), 2)
    d.text((780, 130), "EXPANDED MATCH TARGETS", fill=(20, 83, 45), font=font_header)
    
    draw_rounded_rect(d, (780, 185, 1040, 305), 6, (255, 255, 255), (134, 239, 172), 1)
    d.text((795, 200), "Augmented Lexical Vector", fill=(20, 83, 45), font=font_bold_small)
    d.text((795, 225), "Term Frequency weights computed", fill=(100, 116, 139), font=font_small)
    d.text((795, 245), "across expanded synonym bag-of-words.", fill=(100, 116, 139), font=font_small)
    d.text((795, 270), "Feeds Tier-2 In-Memory TF-IDF.", fill=(20, 83, 45), font=font_small)

    draw_rounded_rect(d, (780, 335, 1040, 455), 6, (255, 255, 255), (134, 239, 172), 1)
    d.text((795, 350), "Augmented Semantic Prompt", fill=(20, 83, 45), font=font_bold_small)
    d.text((795, 375), "Dense embedding model encodes", fill=(100, 116, 139), font=font_small)
    d.text((795, 395), "expanded JD contextual representation.", fill=(100, 116, 139), font=font_small)
    d.text((795, 420), "Feeds Tier-1 Dense Vectors.", fill=(20, 83, 45), font=font_small)

    im.save('diagrams/fig_4_4_skill_expansion.png', quality=95)

# ==============================================================================
# Diagram 4.5: Semantic Matching & Fallback Funnel
# ==============================================================================
def make_fig_4_5():
    w, h = 1100, 780
    im = Image.new('RGB', (w, h), (255, 255, 255))
    d = ImageDraw.Draw(im)

    d.rectangle([(0, 0), (w-1, h-1)], outline=(226, 232, 240), width=2)
    d.rectangle([(0, 0), (w, 65)], fill=(15, 23, 42))
    d.text((30, 20), "Figure 4.5: Semantic Matching & Two-Tier Fallback Funnel", fill=(255, 255, 255), font=font_title)

    # Ingestion point
    draw_rounded_rect(d, (380, 90, 720, 150), 8, (241, 245, 249), (148, 163, 184), 2)
    d.text((410, 105), "Evaluate Candidate Against Job Description", fill=(15, 23, 42), font=font_bold_small)
    d.text((435, 128), "Triggered via REST API or Agent Console", fill=(100, 116, 139), font=font_small)

    draw_arrow(d, (550, 150), (550, 185), color=(51, 65, 85), width=2)

    # Tier-1 Primary Engine
    draw_rounded_rect(d, (300, 185, 800, 275), 8, (239, 246, 255), (147, 197, 253), 2)
    d.text((320, 200), "TIER 1 (PRIMARY): DENSE VECTOR EMBEDDINGS", fill=(30, 58, 138), font=font_header)
    d.text((320, 228), "• Calls Ollama (nomic-embed-text 768d) or OpenAI (text-embedding-3 1536d)", fill=(71, 85, 105), font=font_small)
    d.text((320, 248), "• Computes Vector Cosine Similarity: Sim = (E_JD · E_CV) / (||E_JD|| · ||E_CV||)", fill=(71, 85, 105), font=font_small)

    # Fork
    draw_arrow(d, (420, 275), (420, 395), color=(16, 185, 129), width=3)
    d.text((340, 330), "Success (Cloud/Local API OK)", fill=(22, 101, 52), font=font_bold_small)

    draw_arrow(d, (680, 275), (850, 320), color=(220, 38, 38), width=3)
    d.text((710, 290), "API Rate-Limit / Timeout", fill=(185, 28, 28), font=font_bold_small)

    # Failover catch
    draw_rounded_rect(d, (720, 320, 1060, 375), 6, (254, 242, 242), (252, 165, 165), 1)
    d.text((735, 332), "Failover Interceptor (4.20 ms Latency)", fill=(153, 27, 27), font=font_bold_small)
    d.text((735, 352), "Transparently catches exception without crashing", fill=(100, 116, 139), font=font_small)

    draw_arrow(d, (890, 375), (750, 415), color=(220, 38, 38), width=2)

    # Tier-2 Fallback Engine
    draw_rounded_rect(d, (580, 415, 1060, 505), 8, (254, 243, 199), (252, 211, 77), 2)
    d.text((600, 430), "TIER 2 (FALLBACK): LOCAL IN-MEMORY TF-IDF", fill=(146, 64, 14), font=font_header)
    d.text((600, 458), "• Normalized Term Frequency: TF(t,d) = f(t,d) / sum(f(t',d))", fill=(120, 53, 15), font=font_small)
    d.text((600, 478), "• Inverse Document Frequency: IDF = ln(1 + |D| / (1 + |d: t in d|))", fill=(120, 53, 15), font=font_small)

    # Merging Score
    draw_rounded_rect(d, (300, 395, 540, 465), 8, (240, 253, 244), (134, 239, 172), 2)
    d.text((320, 410), "Normalized Fit Score", fill=(20, 83, 45), font=font_bold_small)
    d.text((320, 435), "Output: Float 0.0 - 1.0 (0% - 100%)", fill=(71, 85, 105), font=font_small)

    draw_arrow(d, (700, 505), (540, 450), color=(146, 64, 14), width=2)
    draw_arrow(d, (420, 465), (420, 530), color=(51, 65, 85), width=3)

    # Funnel Gate (>= 0.65)
    draw_rounded_rect(d, (260, 530, 580, 600), 8, (245, 243, 255), (221, 214, 254), 2)
    d.text((310, 545), "Shortlisting Threshold Gate", fill=(107, 33, 168), font=font_header)
    d.text((330, 570), "Condition: similarity_score >= 0.65", fill=(88, 28, 135), font=font_bold_small)

    draw_arrow(d, (260, 565), (140, 630), color=(220, 38, 38), width=3)
    d.text((100, 600), "Score < 0.65 (Sub-threshold)", fill=(185, 28, 28), font=font_small)

    draw_arrow(d, (500, 600), (500, 640), color=(16, 185, 129), width=3)
    d.text((515, 615), "Score >= 0.65 (Top-Tier)", fill=(22, 101, 52), font=font_bold_small)

    # Sub-threshold box
    draw_rounded_rect(d, (40, 630, 320, 740), 8, (248, 250, 252), (203, 213, 225), 2)
    d.text((55, 645), "Sub-Threshold Candidate", fill=(100, 116, 139), font=font_bold_small)
    d.text((55, 670), "• Status: New / Screened Out", fill=(71, 85, 105), font=font_small)
    d.text((55, 690), "• Bypasses costly LLM inference", fill=(71, 85, 105), font=font_small)
    d.text((55, 710), "• Direct polite rejection email draft", fill=(71, 85, 105), font=font_small)

    # Shortlist LLM Deep Synthesis
    draw_rounded_rect(d, (360, 640, 1060, 740), 8, (240, 253, 244), (134, 239, 172), 2)
    d.text((380, 655), "TARGETED GENERATIVE LLM SYNTHESIS (Gemini 1.5 Pro / LLaMA 3.2)", fill=(20, 83, 45), font=font_header)
    d.text((380, 685), "• Synthesizes executive candidate career summary and highlights", fill=(71, 85, 105), font=font_small)
    d.text((380, 705), "• Generates algorithmic fit justification with evidenced vs missing skill checklist", fill=(71, 85, 105), font=font_small)
    d.text((380, 725), "• Produces 5 custom technical interview questions probing candidate gap areas", fill=(71, 85, 105), font=font_small)

    im.save('diagrams/fig_4_5_semantic_matching.png', quality=95)

# ==============================================================================
# Diagram 4.6: Candidate Scoring, Ranking & Explainability Suite
# ==============================================================================
def make_fig_4_6():
    w, h = 1100, 680
    im = Image.new('RGB', (w, h), (255, 255, 255))
    d = ImageDraw.Draw(im)

    d.rectangle([(0, 0), (w-1, h-1)], outline=(226, 232, 240), width=2)
    d.rectangle([(0, 0), (w, 65)], fill=(15, 23, 42))
    d.text((30, 20), "Figure 4.6: Candidate Scoring, Ranking & Explainability Suite", fill=(255, 255, 255), font=font_title)

    # Top: Relational Candidate Junction
    draw_rounded_rect(d, (50, 95, 1050, 195), 8, (248, 250, 252), (203, 213, 225), 2)
    d.text((70, 110), "RELATIONAL JUNCTION: 'Candidate' RECORD", fill=(15, 23, 42), font=font_header)
    d.text((70, 140), "Primary Key: id  |  Foreign Keys: resume_id (Cascade), jd_id (Cascade)  |  Timestamps: created_at, updated_at", fill=(71, 85, 105), font=font_body)
    d.text((70, 165), "Batch Commit: All candidates scored in bulk and ordered descending by similarity_score (Index on similarity_score)", fill=(30, 41, 59), font=font_bold_small)

    draw_arrow(d, (550, 195), (550, 235), color=(51, 65, 85), width=3)

    # Middle: Autonomous Agent Actions
    draw_rounded_rect(d, (50, 235, 1050, 375), 8, (239, 246, 255), (191, 219, 254), 2)
    d.text((70, 250), "AUTONOMOUS RECRUITER AGENT CONSOLE (ReAct Loop)", fill=(30, 58, 138), font=font_header)
    
    agent_steps = [
        ("1. Formulate System Prompt", "Injects DB schema, active JD rubrics, and recruiter goal", (70, 290, 290, 355)),
        ("2. Select & Invoke Typed Tools", "rank_candidates, shortlist_candidates, summarize", (310, 290, 530, 355)),
        ("3. Observe Database Output", "Interrogates committed SQL rows & calculates delta", (550, 290, 770, 355)),
        ("4. Executive Synthesis", "Returns structured decision tables & action pills", (790, 290, 1030, 355))
    ]
    for title, desc, bbox in agent_steps:
        draw_rounded_rect(d, bbox, 6, (255, 255, 255), (147, 197, 253), 1)
        d.text((bbox[0]+10, bbox[1]+10), title, fill=(30, 58, 138), font=font_bold_small)
        d.text((bbox[0]+10, bbox[1]+35), desc[:26], fill=(100, 116, 139), font=font_small)

    draw_arrow(d, (550, 375), (550, 415), color=(51, 65, 85), width=3)

    # Bottom: 4 Explainability Pillars
    draw_rounded_rect(d, (50, 415, 1050, 640), 10, (240, 253, 244), (187, 247, 208), 2)
    d.text((70, 430), "FOUR EXPLAINABILITY & AUDITING ARTIFACTS", fill=(20, 83, 45), font=font_header)
    
    pillars = [
        ("1. Transparent Score", "Explicit cosine similarity formula. Clamped <= 100%. Color-coded pills (High/Mid/Low fit).", (70, 470, 290, 615)),
        ("2. Executive Summary", "LLM-generated qualitative synopsis of career tenure, competencies, and domain achievements.", (310, 470, 530, 615)),
        ("3. Evidence Reasoning", "Algorithmic breakdown detailing which JD requirements match resume content vs. gaps.", (550, 470, 770, 615)),
        ("4. Tailored Questions", "5 dynamic technical questions calibrated to probe candidate unevidenced skill areas.", (790, 470, 1030, 615))
    ]
    for title, desc, bbox in pillars:
        draw_rounded_rect(d, bbox, 6, (255, 255, 255), (134, 239, 172), 1)
        d.text((bbox[0]+12, bbox[1]+12), title, fill=(20, 83, 45), font=font_bold_small)
        d.text((bbox[0]+12, bbox[1]+40), desc[:28], fill=(71, 85, 105), font=font_small)
        d.text((bbox[0]+12, bbox[1]+60), desc[28:56], fill=(71, 85, 105), font=font_small)
        if len(desc) > 56:
            d.text((bbox[0]+12, bbox[1]+80), desc[56:85], fill=(71, 85, 105), font=font_small)

    im.save('diagrams/fig_4_6_candidate_scoring.png', quality=95)

# ==============================================================================
# Diagram 5.1: Database ERD
# ==============================================================================
def make_fig_5_1():
    w, h = 1100, 720
    im = Image.new('RGB', (w, h), (255, 255, 255))
    d = ImageDraw.Draw(im)

    d.rectangle([(0, 0), (w-1, h-1)], outline=(226, 232, 240), width=2)
    d.rectangle([(0, 0), (w, 65)], fill=(15, 23, 42))
    d.text((30, 20), "Figure 5.1: Relational Data Model & Entity Relationship Diagram (ERD)", fill=(255, 255, 255), font=font_title)

    # JOB_DESCRIPTION
    draw_rounded_rect(d, (60, 100, 340, 310), 8, (241, 245, 249), (203, 213, 225), 2)
    draw_rounded_rect(d, (60, 100, 340, 140), 8, (30, 41, 59), (30, 41, 59), 2)
    d.text((80, 112), "JOB_DESCRIPTION", fill=(255, 255, 255), font=font_bold_small)
    jd_cols = [
        "id: Integer [PK, AutoIncrement]",
        "title: String(255)",
        "department: String(100)",
        "description: Text",
        "required_skills: Text",
        "created_at: DateTime [UTC]",
        "updated_at: DateTime [UTC]"
    ]
    y = 150
    for col in jd_cols:
        d.text((75, y), col, fill=(51, 65, 85), font=font_small)
        y += 22

    # RESUME
    draw_rounded_rect(d, (60, 360, 340, 680), 8, (241, 245, 249), (203, 213, 225), 2)
    draw_rounded_rect(d, (60, 360, 340, 400), 8, (30, 41, 59), (30, 41, 59), 2)
    d.text((80, 372), "RESUME", fill=(255, 255, 255), font=font_bold_small)
    res_cols = [
        "id: Integer [PK, AutoIncrement]",
        "file_name: String(255)",
        "file_path: String(500)",
        "file_hash: String(64) [Unique, SHA-256]",
        "candidate_name: String(255)",
        "email: String(255) [Index]",
        "phone: String(50)",
        "raw_text: Text [Auditing]",
        "education: Text",
        "experience: Text",
        "skills: Text",
        "created_at: DateTime [UTC]"
    ]
    y = 410
    for col in res_cols:
        d.text((75, y), col, fill=(51, 65, 85), font=font_small)
        y += 21

    # CANDIDATE (Central Junction)
    draw_rounded_rect(d, (420, 200, 720, 560), 8, (239, 246, 255), (147, 197, 253), 2)
    draw_rounded_rect(d, (420, 200, 720, 240), 8, (30, 58, 138), (30, 58, 138), 2)
    d.text((440, 212), "CANDIDATE (Junction Model)", fill=(255, 255, 255), font=font_bold_small)
    cand_cols = [
        "id: Integer [PK, AutoIncrement]",
        "resume_id: Integer [FK -> resumes.id]",
        "jd_id: Integer [FK -> job_descriptions.id]",
        "similarity_score: Float [Index]",
        "status: String(50) [Default: 'New']",
        "notes: Text",
        "ai_summary: Text",
        "match_explanation: Text",
        "email_status: String(50)",
        "calendar_event_id: String(255)",
        "meeting_link: String(255)",
        "created_at: DateTime [UTC]",
        "updated_at: DateTime [UTC]"
    ]
    y = 250
    for col in cand_cols:
        d.text((435, y), col, fill=(30, 58, 138), font=font_small)
        y += 22

    # RECRUITMENT_STAGE
    draw_rounded_rect(d, (780, 100, 1060, 310), 8, (240, 253, 244), (187, 247, 208), 2)
    draw_rounded_rect(d, (780, 100, 1060, 140), 8, (20, 83, 45), (20, 83, 45), 2)
    d.text((800, 112), "RECRUITMENT_STAGE", fill=(255, 255, 255), font=font_bold_small)
    stage_cols = [
        "id: Integer [PK, AutoIncrement]",
        "candidate_id: Integer [FK -> candidates.id]",
        "stage_name: String(100)",
        "status: String(50)",
        "scheduled_date: DateTime",
        "feedback: Text",
        "created_at: DateTime [UTC]",
        "updated_at: DateTime [UTC]"
    ]
    y = 150
    for col in stage_cols:
        d.text((795, y), col, fill=(20, 83, 45), font=font_small)
        y += 22

    # MEETING
    draw_rounded_rect(d, (780, 380, 1060, 600), 8, (254, 243, 199), (252, 211, 77), 2)
    draw_rounded_rect(d, (780, 380, 1060, 420), 8, (146, 64, 14), (146, 64, 14), 2)
    d.text((800, 392), "MEETING", fill=(255, 255, 255), font=font_bold_small)
    meet_cols = [
        "id: Integer [PK, AutoIncrement]",
        "candidate_id: Integer [FK -> candidates.id]",
        "title: String(255)",
        "scheduled_at: DateTime [Index]",
        "duration_minutes: Integer",
        "meeting_link: String(500)",
        "notes: Text",
        "created_at: DateTime [UTC]",
        "updated_at: DateTime [UTC]"
    ]
    y = 430
    for col in meet_cols:
        d.text((795, y), col, fill=(146, 64, 14), font=font_small)
        y += 22

    # Relations
    draw_arrow(d, (340, 200), (420, 280), color=(71, 85, 105), width=2)
    d.text((360, 230), "1:N", fill=(71, 85, 105), font=font_bold_small)

    draw_arrow(d, (340, 480), (420, 400), color=(71, 85, 105), width=2)
    d.text((360, 430), "1:N", fill=(71, 85, 105), font=font_bold_small)

    draw_arrow(d, (720, 280), (780, 200), color=(71, 85, 105), width=2)
    d.text((740, 230), "1:N", fill=(71, 85, 105), font=font_bold_small)

    draw_arrow(d, (720, 440), (780, 480), color=(71, 85, 105), width=2)
    d.text((740, 450), "1:N", fill=(71, 85, 105), font=font_bold_small)

    im.save('diagrams/fig_5_1_relational_erd.png', quality=95)

if __name__ == '__main__':
    print('Generating Diagram 4.1...')
    make_fig_4_1()
    print('Generating Diagram 4.2...')
    make_fig_4_2()
    print('Generating Diagram 4.3...')
    make_fig_4_3()
    print('Generating Diagram 4.4...')
    make_fig_4_4()
    print('Generating Diagram 4.5...')
    make_fig_4_5()
    print('Generating Diagram 4.6...')
    make_fig_4_6()
    print('Generating Diagram 5.1...')
    make_fig_5_1()
    print('All diagrams generated successfully!')