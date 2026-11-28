import logging
from datetime import datetime, timedelta
from sqlalchemy.orm import Session, joinedload

from recruiter_workflow.models import Candidate, JobDescription, Resume, RecruitmentStage, Meeting
from recruiter_workflow.services.embedding_service import compute_similarity
from recruiter_workflow.services.llm_service import _call_llm, generate_summary, generate_interview_questions
from recruiter_workflow.services.calendar_service import create_google_calendar_event
from recruiter_workflow.services.email_service import generate_email, send_email_notification

logger = logging.getLogger(__name__)


def run_candidate_workflow(db: Session, candidate_id: int) -> dict:
    """Run the autonomous screening workflow for a candidate.
    
    Processes the candidate through ranking, match explanation, summary, 
    interview questions, and screening stage tracking.
    """
    logger.info(f"Triggering automated workflow for candidate ID {candidate_id}")
    
    candidate = (
        db.query(Candidate)
        .options(
            joinedload(Candidate.resume),
            joinedload(Candidate.job_description)
        )
        .filter(Candidate.id == candidate_id)
        .first()
    )
    
    if not candidate:
        logger.error(f"Candidate {candidate_id} not found")
        return {"success": False, "error": f"Candidate {candidate_id} not found"}
        
    resume = candidate.resume
    jd = candidate.job_description
    
    if not resume or not jd:
        logger.error(f"Candidate {candidate_id} is missing resume or job description link")
        return {"success": False, "error": "Missing resume or job description association"}
        
    jd_text = f"{jd.title}\n{jd.description}\n{jd.required_skills or ''}"
    
    # ─── Step 1: Rank Candidate ───
    if not candidate.similarity_score:
        logger.info(f"Computing similarity score for candidate {candidate_id}")
        score = compute_similarity(jd_text, resume.raw_text)
        candidate.similarity_score = score
        db.flush()
    
    # ─── Step 2: Generate Explainable Match Score ───
    if not candidate.explanation:
        logger.info(f"Generating match score explanation for candidate {candidate_id}")
        score_val = candidate.similarity_score or 0.0
        score_pct = round(score_val * 100 if score_val <= 1.0 else score_val, 1)
        score_pct = max(0.0, min(100.0, score_pct))
        explanation_prompt = (
            f"Write a clear, professional, and explainable summary (2-3 sentences) explaining why candidate "
            f"'{resume.candidate_name}' received a match score of {score_pct}% for the role '{jd.title}' "
            f"based on their resume and the job description. Focus on matching skills, experience, and key gaps."
        )
        explanation = _call_llm(
            system_prompt="You are a professional recruiting assistant explaining match similarity scores to a hiring manager.",
            user_prompt=explanation_prompt,
            max_tokens=250,
            temperature=0.3
        )
        if not explanation:
            explanation = f"Match similarity calculated at {score_pct}%. Candidate demonstrates key overlap in technical skills specified in the Job Description. Detailed review of gaps is advised."
        candidate.explanation = explanation
        db.flush()
        
    # ─── Step 3: Generate Summary ───
    if not candidate.summary:
        logger.info(f"Generating candidate summary for candidate {candidate_id}")
        score_val = candidate.similarity_score or 0.0
        score_pct = round(score_val * 100 if score_val <= 1.0 else score_val, 1)
        score_pct = max(0.0, min(100.0, score_pct))
        
        fit_tier = "Strong Fit" if score_pct >= 75 else ("Moderate Fit" if score_pct >= 50 else "Potential / Developmental Fit")
        summary_prompt = (
            f"Candidate: {resume.candidate_name}\n"
            f"Target Role: {jd.title}\n"
            f"Match Score: {score_pct}%\n"
            f"Alignment Tier: {fit_tier}\n\n"
            f"Write a concise, professional 3-sentence executive summary reflecting the actual match score ({score_pct}%). "
            f"Do not claim a 'strong fit' if the score is low. Accurately state verified skills, gaps, and relevance to the role."
        )
        summary = _call_llm(
            system_prompt="You are an objective recruiting analyst providing evidence-based candidate summaries calibrated directly to their similarity score.",
            user_prompt=summary_prompt,
            max_tokens=300,
            temperature=0.2
        )
        if not summary:
            summary = generate_summary(resume.raw_text, jd_text)
        candidate.summary = summary
        db.flush()
        
    # ─── Step 4: Generate Personalized Interview Questions ───
    if not candidate.interview_questions:
        logger.info(f"Generating interview questions for candidate {candidate_id}")
        questions = generate_interview_questions(resume.raw_text, jd_text, count=5)
        candidate.interview_questions = "\n".join(questions)
        db.flush()
    else:
        questions = candidate.interview_questions.split("\n")
        
    # ─── Step 5: Update Recruitment Stage to Screening ───
    stage = RecruitmentStage(
        candidate_id=candidate.id,
        stage="Screening",
        notes="Automated screening completed. Ready for interview scheduling."
    )
    db.add(stage)
    candidate.status = "Screening"
    db.flush()
    
    db.commit()
    logger.info(f"Candidate processing completed successfully for candidate {candidate_id}")
    
    return {
        "success": True,
        "candidate_id": candidate_id,
        "similarity_score": candidate.similarity_score,
        "explanation": candidate.explanation,
        "summary": candidate.summary
    }


def schedule_and_email_candidate(db: Session, candidate_id: int) -> dict:
    """Schedule an interview and send outreach email for a selected candidate."""
    candidate = db.query(Candidate).options(
        joinedload(Candidate.resume),
        joinedload(Candidate.job_description)
    ).filter(Candidate.id == candidate_id).first()

    if not candidate or not candidate.resume:
        return {"success": False, "error": f"Candidate or resume not found for ID {candidate_id}"}
        
    jd = candidate.job_description or db.query(JobDescription).filter(JobDescription.id == candidate.jd_id).first()
    role_title = jd.title if jd else "Open Position"
    candidate_name = candidate.resume.candidate_name or "Candidate"
    recipient_email = (candidate.resume.email or "").strip()
    
    # Update stage to Technical Interview
    scheduled_time = datetime.utcnow() + timedelta(days=1, hours=2)
    stage = RecruitmentStage(
        candidate_id=candidate.id,
        stage="Technical Interview",
        scheduled_date=scheduled_time,
        notes="Automated technical interview scheduled."
    )
    db.add(stage)
    candidate.status = "Interview"
    db.flush()
    
    # Schedule Google Calendar Event & Get Link
    questions = candidate.interview_questions.split("\n") if candidate.interview_questions else []
    logger.info(f"Scheduling calendar event for candidate {candidate_id}")
    meeting_details = create_google_calendar_event(
        summary=f"Technical Interview: {candidate_name} - {role_title}",
        attendee_email=recipient_email or "candidate@example.com",
        start_time=scheduled_time,
        duration_minutes=45,
        description=f"Technical Interview for candidate {candidate_name}.\n\nTailored Interview Questions:\n" + "\n".join([f"- {q}" for q in questions])
    )
    
    event_id = meeting_details.get("event_id")
    meeting_link = meeting_details.get("meeting_link")
    
    candidate.calendar_event_id = event_id
    candidate.meeting_link = meeting_link
    candidate.scheduled_date = scheduled_time
    
    meeting = Meeting(
        candidate_id=candidate.id,
        title=f"Technical Interview: {candidate_name}",
        meeting_link=meeting_link,
        scheduled_at=scheduled_time,
        duration_minutes=45,
        attendees=recipient_email or "candidate@example.com",
        notes=f"Auto-generated Google Calendar meeting. Event ID: {event_id}",
    )
    db.add(meeting)
    db.flush()
    
    # Generate Interview Invitation Email
    logger.info(f"Drafting automated interview email for candidate {candidate_id}")
    email_draft = generate_email(
        candidate_id=candidate.id,
        template_type="interview_scheduling",
        candidate_name=candidate_name,
        position=role_title,
        stage="Technical Interview",
        scheduled_date=scheduled_time.strftime("%Y-%m-%d %H:%M UTC")
    )
    
    # Send Email Automatically
    target_email = recipient_email or f"{candidate_name.lower().replace(' ', '.')}@example.com"
    send_result = send_email_notification(
        to_email=target_email,
        subject=email_draft["subject"],
        body=email_draft["body"]
    )
    
    if send_result.get("success"):
        candidate.email_status = "Sent"
        candidate.email_error_reason = None
        logger.info(f"Interview invitation email sent to {target_email}")
    else:
        candidate.email_status = "Failed"
        candidate.email_error_reason = send_result.get("error", "Unknown email sending error")
        logger.error(f"Email automation failed for candidate {candidate_id}: {candidate.email_error_reason}")
    
    db.commit()
    logger.info(f"Scheduling and emailing completed for candidate {candidate_id}")
    
    return {
        "success": True,
        "candidate_id": candidate_id,
        "candidate_name": candidate_name,
        "decision": "Selected (Next Round / Interview)",
        "meeting_link": candidate.meeting_link,
        "calendar_event_id": candidate.calendar_event_id,
        "email_status": candidate.email_status,
        "email_error_reason": candidate.email_error_reason
    }


def reject_and_email_candidate(db: Session, candidate_id: int) -> dict:
    """Update status to Rejected and send polite rejection email to candidate."""
    candidate = db.query(Candidate).options(
        joinedload(Candidate.resume),
        joinedload(Candidate.job_description)
    ).filter(Candidate.id == candidate_id).first()

    if not candidate or not candidate.resume:
        return {"success": False, "error": f"Candidate or resume not found for ID {candidate_id}"}
        
    jd = candidate.job_description or db.query(JobDescription).filter(JobDescription.id == candidate.jd_id).first()
    role_title = jd.title if jd else "Open Position"
    candidate_name = candidate.resume.candidate_name or "Candidate"
    recipient_email = (candidate.resume.email or "").strip()
    
    # Update stage to Rejected
    stage = RecruitmentStage(
        candidate_id=candidate.id,
        stage="Rejected",
        notes="Application decision: candidate not moved to next round."
    )
    db.add(stage)
    candidate.status = "Rejected"
    db.flush()
    
    # Generate Rejection Email
    logger.info(f"Drafting automated rejection email for candidate {candidate_id}")
    email_draft = generate_email(
        candidate_id=candidate.id,
        template_type="rejection",
        candidate_name=candidate_name,
        position=role_title,
    )
    
    # Send Email Automatically
    target_email = recipient_email or f"{candidate_name.lower().replace(' ', '.')}@example.com"
    send_result = send_email_notification(
        to_email=target_email,
        subject=email_draft["subject"],
        body=email_draft["body"]
    )
    
    if send_result.get("success"):
        candidate.email_status = "Sent"
        candidate.email_error_reason = None
        logger.info(f"Rejection email sent to {target_email}")
    else:
        candidate.email_status = "Failed"
        candidate.email_error_reason = send_result.get("error", "Unknown email sending error")
        logger.error(f"Rejection email failed for candidate {candidate_id}: {candidate.email_error_reason}")
        
    db.commit()
    
    return {
        "success": True,
        "candidate_id": candidate_id,
        "candidate_name": candidate_name,
        "decision": "Rejected",
        "email_status": candidate.email_status,
        "email_error_reason": candidate.email_error_reason
    }


def batch_update_candidates_with_emails(db: Session, jd_id: int, selected_candidate_ids: list[int]) -> dict:
    """Recruiter Batch Decision:
    - Selected candidate IDs -> status 'Interview', scheduled Google Meet, and sent Interview Invite email.
    - All remaining candidates for this role -> status 'Rejected', and sent polite Rejection email.
    """
    jd = db.query(JobDescription).filter(JobDescription.id == jd_id).first()
    if not jd:
        return {"success": False, "error": f"Job Description #{jd_id} not found"}

    candidates = db.query(Candidate).filter(Candidate.jd_id == jd_id).all()
    if not candidates:
        return {"success": False, "error": "No candidates found for this role."}

    selected_set = set(selected_candidate_ids)
    results = {
        "success": True,
        "jd_id": jd_id,
        "role_title": jd.title,
        "selected_count": 0,
        "rejected_count": 0,
        "email_logs": []
    }

    for c in candidates:
        if c.id in selected_set:
            res = schedule_and_email_candidate(db, c.id)
            results["selected_count"] += 1
        else:
            res = reject_and_email_candidate(db, c.id)
            results["rejected_count"] += 1
            
        results["email_logs"].append(res)

    return results
