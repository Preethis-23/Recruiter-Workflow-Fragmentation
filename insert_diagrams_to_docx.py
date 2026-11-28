import os
import docx
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.text.paragraph import Paragraph

def insert_paragraph_after(paragraph):
    new_p = OxmlElement('w:p')
    paragraph._p.addnext(new_p)
    return Paragraph(new_p, paragraph._parent)

def add_figure_after(paragraph, image_path, caption):
    # Insert caption paragraph first, then image paragraph before caption,
    # or insert image after paragraph, then insert caption after image.
    img_p = insert_paragraph_after(paragraph)
    img_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = img_p.add_run()
    run.add_picture(image_path, width=Inches(5.8))
    
    cap_p = insert_paragraph_after(img_p)
    cap_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    c_run = cap_p.add_run(caption)
    c_run.bold = True
    c_run.font.size = Pt(10)
    c_run.font.color.rgb = RGBColor(15, 23, 42)
    return cap_p

def process():
    src = r'C:\Users\preethis\.gemini\antigravity\brain\5131471e-b031-422f-9b75-1477d99342da\.user_uploaded\media_1794775504096_6d2893d7.docx'
    dst = 'PROJECT_REPORT_PHASE_I.docx'
    
    doc = docx.Document(src)
    
    # Target insertion points
    targets = [
        ("Architecture flow (Figure 4.1", "diagrams/fig_4_1_overall_architecture.png", "Figure 4.1: Overall system architecture — client, Django gateway, Redis broker, Celery workers, AI engine and PostgreSQL data tier"),
        ("4.2  Frontend Architecture", "diagrams/fig_4_2_frontend_architecture.png", "Figure 4.2: Frontend architecture — single-page interface, auto-hide sidebar, candidate profile modal and synchronised views"),
        ("4.5  Resume Processing Architecture", "diagrams/fig_4_3_resume_processing.png", "Figure 4.3: Resume processing and information extraction pipeline — upload, SHA-256 hash, text extraction, heuristics and section chunking"),
        ("4.6  Job Description and Skill Extraction Architecture", "diagrams/fig_4_4_skill_expansion.png", "Figure 4.4: Job description analysis and skill expansion — required skills expanded to conceptual synonyms (e.g. GCP -> BigQuery, GKE, Vertex AI)"),
        ("4.7  Semantic Matching Architecture", "diagrams/fig_4_5_semantic_matching.png", "Figure 4.5: Semantic matching and candidate comparison — two-tier embedding / TF-IDF funnel with 0.65 threshold"),
        ("4.8  Candidate Scoring and Ranking Architecture", "diagrams/fig_4_6_candidate_scoring.png", "Figure 4.6: Candidate scoring, ranking and explainability — score, summary, explanation and interview questions"),
        ("5.9  Integration of All Functional Modules", "diagrams/fig_5_1_relational_erd.png", "Figure 5.1: Relational data model and entity relationship diagram (ERD)")
    ]
    
    # We find matching paragraphs and insert figures right after the target block
    for pattern, img, cap in targets:
        matched = None
        for p in doc.paragraphs:
            if pattern in p.text:
                matched = p
                break
        if matched:
            print(f"Matched target: '{pattern[:30]}...' -> inserting {img}")
            add_figure_after(matched, img, cap)
        else:
            print(f"WARNING: target not found for pattern: '{pattern}'")

    doc.save(dst)
    print(f"Successfully generated {dst} with all diagrams embedded!")

if __name__ == '__main__':
    process()

