import os
import json
import hashlib
from datetime import datetime
from typing import Optional

from django.http import JsonResponse, HttpResponse, HttpResponseNotFound, HttpResponseBadRequest, HttpResponseRedirect
from django.views.decorators.csrf import csrf_exempt
from django.conf import settings as django_settings

from sqlalchemy.orm import joinedload
from recruiter_workflow.config import settings
from recruiter_workflow.database import SessionLocal
from recruiter_workflow.models import JobDescription, Resume, Candidate, RecruitmentStage, Meeting, CandidateReply, AgentChatSession, PlatformErrorReport
from recruiter_workflow.schemas import (
    JobDescriptionCreate,
    JobDescriptionUpdate,
    JobDescriptionResponse,
    ResumeResponse,
    CandidateResponse,
    RecruitmentStageResponse,
    MeetingResponse,
)
from recruiter_workflow.services.parser_service import extract_text, parse_resume_sections
from recruiter_workflow.services.ranking_service import rank_resumes_for_jd, get_ranked_candidates
from recruiter_workflow.services.llm_service import generate_summary, generate_interview_questions
from recruiter_workflow.services.email_service import generate_email, send_email_notification, enqueue_email_notification, sync_imap_candidate_replies
from recruiter_workflow.services.agent_service import execute_agent, execute_pipeline, AGENT_TOOLS


def _get_db():
    return SessionLocal()


def _json_body(request):
    try:
        if request.body:
            return json.loads(request.body.decode('utf-8'))
        return {}
    except Exception:
        return {}


# ─── Index & Health ─────────────────────────────────────────────────────────

def index_view(request):
    """Redirect root URL to the new workspace UI."""
    return HttpResponseRedirect('/workspace/index.html')


def health_check(request):
    """Health check endpoint."""
    return JsonResponse({
        "status": "healthy",
        "service": "recruiter-workflow-fragmentation",
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT,
        "llm_provider": settings.LLM_PROVIDER,
        "debug": bool(django_settings.DEBUG),
    })


# ─── Job Descriptions ───────────────────────────────────────────────────────

@csrf_exempt
def jds_collection(request):
    """List or create job descriptions."""
    db = _get_db()
    try:
        if request.method == 'GET':
            jds = db.query(JobDescription).order_by(JobDescription.created_at.desc()).all()
            data = [JobDescriptionResponse.model_validate(jd).model_dump(mode='json') for jd in jds]
            return JsonResponse(data, safe=False)

        elif request.method == 'POST':
            body = _json_body(request)
            try:
                payload = JobDescriptionCreate(**body)
            except Exception as e:
                return JsonResponse({"detail": str(e)}, status=422)

            existing = db.query(JobDescription).filter(JobDescription.title == payload.title).first()
            if existing:
                return JsonResponse(
                    {"detail": f"A Job Description with the title '{payload.title}' already exists."},
                    status=409
                )

            jd = JobDescription(**payload.model_dump())
            db.add(jd)
            db.commit()
            db.refresh(jd)
            data = JobDescriptionResponse.model_validate(jd).model_dump(mode='json')
            return JsonResponse(data, status=201)

        return JsonResponse({"detail": "Method not allowed"}, status=405)
    finally:
        db.close()


@csrf_exempt
def jd_detail(request, jd_id: int):
    """Get, update, or delete a single job description."""
    db = _get_db()
    try:
        jd = db.query(JobDescription).filter(JobDescription.id == jd_id).first()
        if not jd:
            return JsonResponse({"detail": "Job description not found"}, status=404)

        if request.method == 'GET':
            data = JobDescriptionResponse.model_validate(jd).model_dump(mode='json')
            return JsonResponse(data)

        elif request.method in ('PUT', 'PATCH'):
            body = _json_body(request)
            try:
                payload = JobDescriptionUpdate(**body)
            except Exception as e:
                return JsonResponse({"detail": str(e)}, status=422)

            if payload.title and payload.title != jd.title:
                existing = db.query(JobDescription).filter(JobDescription.title == payload.title).first()
                if existing:
                    return JsonResponse(
                        {"detail": f"A Job Description with the title '{payload.title}' already exists."},
                        status=409
                    )

            for key, value in payload.model_dump(exclude_unset=True).items():
                setattr(jd, key, value)

            db.commit()
            db.refresh(jd)
            data = JobDescriptionResponse.model_validate(jd).model_dump(mode='json')
            return JsonResponse(data)

        elif request.method == 'DELETE':
            # Cascade delete associated candidates, stages, and meetings
            cands = db.query(Candidate).filter(Candidate.jd_id == jd.id).all()
            for c in cands:
                db.query(RecruitmentStage).filter(RecruitmentStage.candidate_id == c.id).delete()
                db.query(Meeting).filter(Meeting.candidate_id == c.id).delete()
                db.delete(c)
            db.delete(jd)
            db.commit()
            return HttpResponse(status=204)

        return JsonResponse({"detail": "Method not allowed"}, status=405)
    finally:
        db.close()


# ─── Resumes ────────────────────────────────────────────────────────────────

@csrf_exempt
def resumes_collection(request):
    """List all resumes with their single applied role."""
    db = _get_db()
    try:
        if request.method == 'GET':
            resumes = db.query(Resume).order_by(Resume.parsed_at.desc()).all()
            data = []
            for r in resumes:
                cand = db.query(Candidate).options(joinedload(Candidate.job_description)).filter(Candidate.resume_id == r.id).first()
                r_dict = ResumeResponse.model_validate(r).model_dump(mode='json')
                r_dict["target_role"] = cand.job_description.title if (cand and cand.job_description) else None
                data.append(r_dict)
            return JsonResponse(data, safe=False)
        return JsonResponse({"detail": "Method not allowed"}, status=405)
    finally:
        db.close()


@csrf_exempt
def resume_detail(request, resume_id: int):
    """Get or delete a single resume."""
    db = _get_db()
    try:
        resume = db.query(Resume).filter(Resume.id == resume_id).first()
        if not resume:
            return JsonResponse({"detail": "Resume not found"}, status=404)

        if request.method == 'GET':
            cand = db.query(Candidate).options(joinedload(Candidate.job_description)).filter(Candidate.resume_id == resume.id).first()
            data = ResumeResponse.model_validate(resume).model_dump(mode='json')
            data["target_role"] = cand.job_description.title if (cand and cand.job_description) else None
            return JsonResponse(data)

        elif request.method == 'DELETE':
            # Cascade delete associated candidates, stages, and meetings
            cands = db.query(Candidate).filter(Candidate.resume_id == resume.id).all()
            for c in cands:
                db.query(RecruitmentStage).filter(RecruitmentStage.candidate_id == c.id).delete()
                db.query(Meeting).filter(Meeting.candidate_id == c.id).delete()
                db.delete(c)
            if resume.file_path and os.path.exists(resume.file_path):
                try:
                    os.remove(resume.file_path)
                except Exception:
                    pass
            db.delete(resume)
            db.commit()
            return HttpResponse(status=204)

        return JsonResponse({"detail": "Method not allowed"}, status=405)
    finally:
        db.close()


@csrf_exempt
def resume_upload(request):
    """Upload and parse a resume file (multipart/form-data)."""
    if request.method != 'POST':
        return JsonResponse({"detail": "Method not allowed"}, status=405)

    if 'file' not in request.FILES:
        return JsonResponse({"detail": "No file uploaded"}, status=400)

    uploaded_file = request.FILES['file']
    jd_id_raw = request.POST.get('jd_id')
    jd_id = int(jd_id_raw) if jd_id_raw and jd_id_raw.isdigit() else None

    filename = uploaded_file.name or "upload"
    ext = os.path.splitext(filename)[1].lower()
    if ext not in (".pdf", ".docx"):
        return JsonResponse({"detail": f"Unsupported file type '{ext}'. Only .pdf and .docx are allowed."}, status=400)

    content = uploaded_file.read()
    if not content:
        return JsonResponse({"detail": "Uploaded file is empty."}, status=400)

    if len(content) > settings.MAX_FILE_SIZE:
        return JsonResponse({"detail": f"File too large. Maximum size is {settings.MAX_FILE_SIZE // (1024*1024)}MB."}, status=400)

    upload_dir = os.path.abspath(settings.UPLOAD_DIR)
    os.makedirs(upload_dir, exist_ok=True)

    content_hash = hashlib.md5(content).hexdigest()[:12]
    safe_name = f"{content_hash}_{filename}"
    file_path = os.path.join(upload_dir, safe_name)

    db = _get_db()
    try:
        existing = db.query(Resume).filter(
            (Resume.file_path == file_path) | (Resume.file_path.like(f"%{filename}"))
        ).first()

        if existing:
            if jd_id:
                candidate = db.query(Candidate).filter(Candidate.resume_id == existing.id, Candidate.jd_id == jd_id).first()
                if candidate:
                    return JsonResponse({"detail": f"Resume '{filename}' is already assigned to this Job Description."}, status=409)
                else:
                    new_candidate = Candidate(jd_id=jd_id, resume_id=existing.id, status="New")
                    db.add(new_candidate)
                    db.commit()
                    db.refresh(new_candidate)

                    # Trigger autonomous workflow
                    from recruiter_workflow.services.pipeline_service import run_candidate_workflow
                    try:
                        run_candidate_workflow(db, new_candidate.id)
                    except Exception as e:
                        import logging
                        logging.getLogger(__name__).error(f"Error running automated workflow: {e}")

                    data = ResumeResponse.model_validate(existing).model_dump(mode='json')
                    return JsonResponse(data, status=201)
            else:
                return JsonResponse({"detail": f"A resume with filename '{filename}' already exists in the general pool."}, status=409)

        with open(file_path, "wb") as f:
            f.write(content)

        try:
            raw_text = extract_text(file_path)
        except (FileNotFoundError, ValueError) as exc:
            if os.path.exists(file_path):
                os.remove(file_path)
            return JsonResponse({"detail": str(exc)}, status=400)

        parsed = parse_resume_sections(raw_text)
        from recruiter_workflow.services.parser_service import extract_all_skills
        all_sk = extract_all_skills(raw_text, parsed.get("skills"))
        clean_skills_str = ", ".join(all_sk) if all_sk else parsed.get("skills")

        resume = Resume(
            file_path=file_path,
            candidate_name=parsed.get("candidate_name"),
            email=parsed.get("email"),
            phone=parsed.get("phone"),
            education=parsed.get("education"),
            skills=clean_skills_str,
            projects=parsed.get("projects"),
            experience=parsed.get("experience"),
            certifications=parsed.get("certifications"),
            raw_text=raw_text,
        )
        db.add(resume)
        db.commit()
        db.refresh(resume)

        if not jd_id:
            # Automatically assign to best-matching active JD so every resume has a Candidate profile
            all_jds = db.query(JobDescription).all()
            if all_jds:
                from recruiter_workflow.services.embedding_service import compute_similarity
                best_jd = max(
                    all_jds,
                    key=lambda j: compute_similarity(f"{j.title}\n{j.description}\n{j.required_skills or ''}", raw_text or "")
                )
                jd_id = best_jd.id

        if jd_id:
            candidate = Candidate(jd_id=jd_id, resume_id=resume.id, status="New")
            db.add(candidate)
            db.commit()
            db.refresh(candidate)

            try:
                rank_resumes_for_jd(db, jd_id)
            except Exception as e:
                import logging
                logging.getLogger(__name__).error(f"Error auto-ranking: {e}")

            from recruiter_workflow.services.pipeline_service import run_candidate_workflow
            try:
                run_candidate_workflow(db, candidate.id)
            except Exception as e:
                import logging
                logging.getLogger(__name__).error(f"Error running automated workflow: {e}")

        data = ResumeResponse.model_validate(resume).model_dump(mode='json')
        return JsonResponse(data, status=201)
    finally:
        db.close()


@csrf_exempt
def resume_upload_path(request):
    """Upload and parse resume from local file path."""
    if request.method != 'POST':
        return JsonResponse({"detail": "Method not allowed"}, status=405)

    body = _json_body(request)
    file_path = body.get("file_path")
    if not file_path:
        return JsonResponse({"detail": "Missing file_path"}, status=400)

    db = _get_db()
    try:
        existing = db.query(Resume).filter(Resume.file_path == file_path).first()
        if existing:
            return JsonResponse({"detail": "Resume with this file path already exists"}, status=409)

        try:
            raw_text = extract_text(file_path)
        except (FileNotFoundError, ValueError) as exc:
            return JsonResponse({"detail": str(exc)}, status=400)

        parsed = parse_resume_sections(raw_text)
        from recruiter_workflow.services.parser_service import extract_all_skills
        all_sk = extract_all_skills(raw_text, parsed.get("skills"))
        clean_skills_str = ", ".join(all_sk) if all_sk else parsed.get("skills")

        resume = Resume(
            file_path=file_path,
            candidate_name=parsed.get("candidate_name"),
            email=parsed.get("email"),
            phone=parsed.get("phone"),
            education=parsed.get("education"),
            skills=clean_skills_str,
            projects=parsed.get("projects"),
            experience=parsed.get("experience"),
            certifications=parsed.get("certifications"),
            raw_text=raw_text,
        )
        db.add(resume)
        db.commit()
        db.refresh(resume)

        data = ResumeResponse.model_validate(resume).model_dump(mode='json')
        return JsonResponse(data, status=201)
    finally:
        db.close()


# ─── Candidates ─────────────────────────────────────────────────────────────

@csrf_exempt
def candidates_collection(request):
    """List candidates, optionally filtered by jd_id and status."""
    if request.method != 'GET':
        return JsonResponse({"detail": "Method not allowed"}, status=405)

    jd_id_raw = request.GET.get('jd_id')
    status_filter = request.GET.get('status_filter')
    jd_id = int(jd_id_raw) if jd_id_raw and jd_id_raw.isdigit() else None

    db = _get_db()
    try:
        if jd_id is not None:
            unranked = db.query(Candidate).filter(Candidate.jd_id == jd_id, Candidate.similarity_score.is_(None)).count()
            if unranked > 0:
                try:
                    rank_resumes_for_jd(db, jd_id)
                except Exception:
                    pass

        query = db.query(Candidate).options(joinedload(Candidate.resume), joinedload(Candidate.job_description))
        if jd_id is not None:
            query = query.filter(Candidate.jd_id == jd_id)
        if status_filter:
            query = query.filter(Candidate.status == status_filter)

        candidates = query.order_by(Candidate.similarity_score.desc().nulls_last(), Candidate.created_at.desc()).all()
        data = [CandidateResponse.model_validate(c).model_dump(mode='json') for c in candidates]
        return JsonResponse(data, safe=False)
    finally:
        db.close()


@csrf_exempt
def candidate_detail(request, candidate_id: int):
    """Get or delete single candidate by ID."""
    db = _get_db()
    try:
        candidate = db.query(Candidate).options(
            joinedload(Candidate.resume), joinedload(Candidate.job_description)
        ).filter(Candidate.id == candidate_id).first()
        if not candidate:
            return JsonResponse({"detail": "Candidate not found"}, status=404)

        if request.method == 'GET':
            data = CandidateResponse.model_validate(candidate).model_dump(mode='json')
            return JsonResponse(data)

        elif request.method == 'DELETE':
            db.query(RecruitmentStage).filter(RecruitmentStage.candidate_id == candidate.id).delete()
            db.query(Meeting).filter(Meeting.candidate_id == candidate.id).delete()
            db.delete(candidate)
            db.commit()
            return HttpResponse(status=204)

        return JsonResponse({"detail": "Method not allowed"}, status=405)
    finally:
        db.close()


@csrf_exempt
def candidate_status_update(request, candidate_id: int):
    """Update candidate status."""
    if request.method != 'PUT':
        return JsonResponse({"detail": "Method not allowed"}, status=405)

    body = _json_body(request)
    new_status = body.get("status")
    if not new_status:
        return JsonResponse({"detail": "Missing status field"}, status=400)

    db = _get_db()
    try:
        candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
        if not candidate:
            return JsonResponse({"detail": "Candidate not found"}, status=404)

        candidate.status = new_status
        db.commit()
        db.refresh(candidate)

        data = CandidateResponse.model_validate(candidate).model_dump(mode='json')
        return JsonResponse(data)
    finally:
        db.close()


@csrf_exempt
def candidate_notes_update(request, candidate_id: int):
    """Update candidate notes."""
    if request.method != 'PUT':
        return JsonResponse({"detail": "Method not allowed"}, status=405)

    body = _json_body(request)
    notes = body.get("notes")

    db = _get_db()
    try:
        candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
        if not candidate:
            return JsonResponse({"detail": "Candidate not found"}, status=404)

        candidate.notes = notes
        db.commit()
        db.refresh(candidate)

        data = CandidateResponse.model_validate(candidate).model_dump(mode='json')
        return JsonResponse(data)
    finally:
        db.close()


@csrf_exempt
def candidate_batch_decision(request):
    """Recruiter batch decision for a JD."""
    if request.method != 'POST':
        return JsonResponse({"detail": "Method not allowed"}, status=405)

    body = _json_body(request)
    jd_id = body.get("jd_id")
    selected_candidate_ids = body.get("selected_candidate_ids", [])

    if jd_id is None:
        return JsonResponse({"detail": "Missing jd_id"}, status=400)

    db = _get_db()
    try:
        jd = db.query(JobDescription).filter(JobDescription.id == jd_id).first()
        if not jd:
            return JsonResponse({"detail": f"Job Description #{jd_id} not found"}, status=404)

        candidates = db.query(Candidate).options(joinedload(Candidate.resume)).filter(Candidate.jd_id == jd_id).all()
        if not candidates:
            return JsonResponse({"detail": "No candidates found for this role."}, status=400)

        selected_ids = set(selected_candidate_ids)
        results = {
            "jd_id": jd_id,
            "role_title": jd.title,
            "selected_count": 0,
            "rejected_count": 0,
            "email_logs": []
        }

        for candidate in candidates:
            resume = candidate.resume
            candidate_name = resume.candidate_name if resume else "Candidate"
            recipient_email = (resume.email if resume and resume.email else "").strip()

            if candidate.id in selected_ids:
                candidate.status = "Interview"
                results["selected_count"] += 1

                email_draft = generate_email(
                    candidate_id=candidate.id,
                    template_type="interview_scheduling",
                    candidate_name=candidate_name,
                    position=jd.title,
                    stage="Technical Interview",
                    scheduled_date=datetime.utcnow().strftime("%Y-%m-%d")
                )

                if recipient_email:
                    send_res = send_email_notification(recipient_email, email_draft["subject"], email_draft["body"])
                    candidate.email_status = "Sent" if send_res.get("success") else "Failed"
                    candidate.email_error_reason = None if send_res.get("success") else send_res.get("error")
                    results["email_logs"].append({
                        "candidate_id": candidate.id,
                        "candidate_name": candidate_name,
                        "email": recipient_email,
                        "decision": "Selected (Next Round)",
                        "email_status": candidate.email_status,
                        "detail": send_res.get("message") or send_res.get("error")
                    })
                else:
                    candidate.email_status = "Failed"
                    candidate.email_error_reason = "No extracted email address on resume"
                    results["email_logs"].append({
                        "candidate_id": candidate.id,
                        "candidate_name": candidate_name,
                        "email": "None",
                        "decision": "Selected (Next Round)",
                        "email_status": "Failed",
                        "detail": "Missing candidate email address"
                    })
            else:
                candidate.status = "Rejected"
                results["rejected_count"] += 1

                email_draft = generate_email(
                    candidate_id=candidate.id,
                    template_type="rejection",
                    candidate_name=candidate_name,
                    position=jd.title
                )

                if recipient_email:
                    send_res = send_email_notification(recipient_email, email_draft["subject"], email_draft["body"])
                    candidate.email_status = "Sent" if send_res.get("success") else "Failed"
                    candidate.email_error_reason = None if send_res.get("success") else send_res.get("error")
                    results["email_logs"].append({
                        "candidate_id": candidate.id,
                        "candidate_name": candidate_name,
                        "email": recipient_email,
                        "decision": "Rejected",
                        "email_status": candidate.email_status,
                        "detail": send_res.get("message") or send_res.get("error")
                    })
                else:
                    candidate.email_status = "Failed"
                    candidate.email_error_reason = "No extracted email address on resume"
                    results["email_logs"].append({
                        "candidate_id": candidate.id,
                        "candidate_name": candidate_name,
                        "email": "None",
                        "decision": "Rejected",
                        "email_status": "Failed",
                        "detail": "Missing candidate email address"
                    })

        db.commit()
        return JsonResponse(results)
    finally:
        db.close()


@csrf_exempt
def candidate_rank(request, jd_id: int):
    """Rank candidates for a JD (POST to recompute, GET to fetch ranked list)."""
    db = _get_db()
    try:
        if request.method == 'POST':
            try:
                results = rank_resumes_for_jd(db, jd_id)
            except ValueError as exc:
                return JsonResponse({"detail": str(exc)}, status=404)
            return JsonResponse({"message": f"Ranked {len(results)} candidates", "results": results})

        elif request.method == 'GET':
            ranked = get_ranked_candidates(db, jd_id)
            return JsonResponse(ranked, safe=False)

        return JsonResponse({"detail": "Method not allowed"}, status=405)
    finally:
        db.close()


@csrf_exempt
def candidate_summary(request, candidate_id: int):
    """Generate AI summary for a candidate."""
    if request.method != 'POST':
        return JsonResponse({"detail": "Method not allowed"}, status=405)

    db = _get_db()
    try:
        candidate = db.query(Candidate).options(
            joinedload(Candidate.resume), joinedload(Candidate.job_description)
        ).filter(Candidate.id == candidate_id).first()

        if not candidate:
            return JsonResponse({"detail": "Candidate not found"}, status=404)
        if not candidate.resume or not candidate.resume.raw_text:
            return JsonResponse({"detail": "Resume raw text not available"}, status=400)

        if not candidate.job_description and candidate.jd_id:
            candidate.job_description = db.query(JobDescription).filter(JobDescription.id == candidate.jd_id).first()

        if candidate.job_description:
            jd_text = (
                f"{candidate.job_description.title}\n"
                f"{candidate.job_description.description}\n"
                f"{candidate.job_description.required_skills or ''}"
            )
        else:
            cand_name = candidate.resume.candidate_name or "Applicant"
            jd_text = f"General Engineering Position for candidate {cand_name}."

        summary = generate_summary(candidate.resume.raw_text, jd_text)
        candidate.summary = summary
        db.commit()

        return JsonResponse({"candidate_id": candidate_id, "summary": summary})
    finally:
        db.close()


@csrf_exempt
def candidate_suggest_role(request):
    """Suggest an alternative role to a candidate."""
    if request.method != 'POST':
        return JsonResponse({"detail": "Method not allowed"}, status=405)

    body = _json_body(request)
    candidate_id = body.get("candidate_id")
    jd_id = body.get("jd_id")

    if not candidate_id or not jd_id:
        return JsonResponse({"detail": "Missing candidate_id or jd_id"}, status=400)

    db = _get_db()
    try:
        candidate = db.query(Candidate).options(joinedload(Candidate.resume)).filter(Candidate.id == candidate_id).first()
        if not candidate or not candidate.resume:
            return JsonResponse({"detail": "Candidate or Resume not found"}, status=404)

        jd = db.query(JobDescription).filter(JobDescription.id == jd_id).first()
        if not jd:
            return JsonResponse({"detail": "Target Job Description not found"}, status=404)

        recipient_email = candidate.resume.email
        if not recipient_email:
            return JsonResponse({"detail": "Candidate does not have an email address"}, status=400)

        subject = f"You might be a great fit for {jd.title}!"
        body_text = f"Hi {candidate.resume.candidate_name},\n\nWe reviewed your profile and feel that you might be a great fit for the '{jd.title}' role we are currently hiring for. \n\nIf you're interested, please let us know or apply directly!\n\nBest,\nRecruiting Team"

        send_res = send_email_notification(recipient_email, subject, body_text)
        if not send_res.get("success"):
            return JsonResponse({"detail": f"Failed to send email: {send_res.get('error')}"}, status=500)

        return JsonResponse({"detail": "Suggestion email sent successfully"})
    finally:
        db.close()


# ─── Stages ─────────────────────────────────────────────────────────────────

@csrf_exempt
def stages_by_candidate(request, candidate_id: int):
    """List or create recruitment stages for a candidate."""
    db = _get_db()
    try:
        candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
        if not candidate:
            return JsonResponse({"detail": "Candidate not found"}, status=404)

        if request.method == 'GET':
            stages = db.query(RecruitmentStage).filter(
                RecruitmentStage.candidate_id == candidate_id
            ).order_by(RecruitmentStage.created_at.asc()).all()
            data = [RecruitmentStageResponse.model_validate(s).model_dump(mode='json') for s in stages]
            return JsonResponse(data, safe=False)

        elif request.method == 'POST':
            body = _json_body(request)
            stage_name = body.get("stage")
            if not stage_name or stage_name not in RecruitmentStage.STAGE_TYPES:
                return JsonResponse(
                    {"detail": f"Invalid stage type. Must be one of: {', '.join(RecruitmentStage.STAGE_TYPES)}"},
                    status=400
                )

            scheduled_date = body.get("scheduled_date")
            if scheduled_date and isinstance(scheduled_date, str):
                try:
                    scheduled_date = datetime.fromisoformat(scheduled_date)
                except Exception:
                    pass

            existing_stage = db.query(RecruitmentStage).filter(
                RecruitmentStage.candidate_id == candidate_id,
                RecruitmentStage.stage == stage_name
            ).first()

            notes_val = body.get("feedback_notes") or body.get("notes") or ""
            new_status = body.get("status") or "Pending"

            if existing_stage:
                existing_stage.status = new_status
                if scheduled_date is not None:
                    existing_stage.scheduled_date = scheduled_date
                if notes_val:
                    existing_stage.notes = notes_val
                    existing_stage.feedback = notes_val
                stage = existing_stage
            else:
                stage = RecruitmentStage(
                    candidate_id=candidate_id,
                    stage=stage_name,
                    status=new_status,
                    scheduled_date=scheduled_date,
                    notes=notes_val,
                    feedback=notes_val,
                )
                db.add(stage)

            # Sync candidate's high-level status appropriately
            if new_status == "Failed":
                candidate.status = "Rejected"
            elif new_status == "Completed" and stage_name == "Offer":
                candidate.status = "Offer"
            elif stage_name in ["Technical Interview", "HR Interview"]:
                if candidate.status not in ["Rejected", "Offer"]:
                    candidate.status = "Interview"

            db.commit()
            db.refresh(stage)

            data = RecruitmentStageResponse.model_validate(stage).model_dump(mode='json')
            return JsonResponse(data, status=201)

        return JsonResponse({"detail": "Method not allowed"}, status=405)
    finally:
        db.close()


@csrf_exempt
def stage_detail(request, stage_id: int):
    """Get, update, or delete a recruitment stage."""
    db = _get_db()
    try:
        stage = db.query(RecruitmentStage).filter(RecruitmentStage.id == stage_id).first()
        if not stage:
            return JsonResponse({"detail": "Stage not found"}, status=404)

        if request.method == 'GET':
            data = RecruitmentStageResponse.model_validate(stage).model_dump(mode='json')
            return JsonResponse(data)

        elif request.method in ('PUT', 'PATCH'):
            body = _json_body(request)
            for k, v in body.items():
                if hasattr(stage, k) and v is not None:
                    if k == 'scheduled_date' and isinstance(v, str):
                        try:
                            v = datetime.fromisoformat(v)
                        except Exception:
                            pass
                    setattr(stage, k, v)

            db.commit()
            db.refresh(stage)
            data = RecruitmentStageResponse.model_validate(stage).model_dump(mode='json')
            return JsonResponse(data)

        elif request.method == 'DELETE':
            db.delete(stage)
            db.commit()
            return HttpResponse(status=204)

        return JsonResponse({"detail": "Method not allowed"}, status=405)
    finally:
        db.close()


# ─── Email ──────────────────────────────────────────────────────────────────

@csrf_exempt
def email_generate(request):
    """Generate templated email for candidate."""
    if request.method != 'POST':
        return JsonResponse({"detail": "Method not allowed"}, status=405)

    body = _json_body(request)
    candidate_id = body.get("candidate_id")
    template_type = body.get("template_type", "interview_scheduling")
    if template_type in ("interview", "interview_invitation"):
        template_type = "interview_scheduling"
    custom_data = body.get("custom_data")

    if not candidate_id:
        return JsonResponse({"detail": "Missing candidate_id"}, status=400)

    db = _get_db()
    try:
        candidate = db.query(Candidate).options(
            joinedload(Candidate.job_description), joinedload(Candidate.resume)
        ).filter(Candidate.id == candidate_id).first()

        if not candidate:
            return JsonResponse({"detail": "Candidate not found"}, status=404)

        candidate_name = candidate.resume.candidate_name if candidate.resume else "Candidate"
        position = candidate.job_description.title if candidate.job_description else "Open Position"

        latest_stage = db.query(RecruitmentStage).filter(
            RecruitmentStage.candidate_id == candidate.id
        ).order_by(RecruitmentStage.created_at.desc()).first()
        stage_name = latest_stage.stage if latest_stage else ""
        scheduled = str(latest_stage.scheduled_date) if latest_stage and latest_stage.scheduled_date else None

        result = generate_email(
            candidate_id=candidate_id,
            template_type=template_type,
            custom_data=custom_data,
            candidate_name=candidate_name,
            position=position,
            stage=stage_name,
            scheduled_date=scheduled,
        )

        return JsonResponse({"subject": result["subject"], "body": result["body"]})
    finally:
        db.close()


@csrf_exempt
def email_send(request):
    """Generate and send templated email to candidate."""
    if request.method != 'POST':
        return JsonResponse({"detail": "Method not allowed"}, status=405)

    body = _json_body(request)
    candidate_id = body.get("candidate_id")
    template_type = body.get("template_type", "interview_scheduling")
    if template_type in ("interview", "interview_invitation"):
        template_type = "interview_scheduling"
    custom_data = body.get("custom_data")

    if not candidate_id:
        return JsonResponse({"detail": "Missing candidate_id"}, status=400)

    db = _get_db()
    try:
        candidate = db.query(Candidate).options(
            joinedload(Candidate.job_description), joinedload(Candidate.resume)
        ).filter(Candidate.id == candidate_id).first()

        if not candidate:
            return JsonResponse({"detail": "Candidate not found"}, status=404)

        candidate_name = candidate.resume.candidate_name if candidate.resume else "Candidate"
        position = candidate.job_description.title if candidate.job_description else "Open Position"

        latest_stage = db.query(RecruitmentStage).filter(
            RecruitmentStage.candidate_id == candidate.id
        ).order_by(RecruitmentStage.created_at.desc()).first()
        stage_name = latest_stage.stage if latest_stage else ""
        scheduled = str(latest_stage.scheduled_date) if latest_stage and latest_stage.scheduled_date else None

        custom_subject = (body.get("subject") or "").strip()
        custom_body = (body.get("body") or "").strip()

        if custom_subject and custom_body:
            result = {"subject": custom_subject, "body": custom_body}
        else:
            result = generate_email(
                candidate_id=candidate_id,
                template_type=template_type,
                custom_data=custom_data,
                candidate_name=candidate_name,
                position=position,
                stage=stage_name,
                scheduled_date=scheduled,
            )

        to_email = (body.get("to_email") or "").strip() or (candidate.resume.email if candidate.resume else "candidate@example.com")
        candidate.email_status = "Queued"
        candidate.email_error_reason = None
        db.commit()
        enqueue_email_notification(
            to_email=to_email,
            subject=result["subject"],
            body=result["body"],
            candidate_id=candidate.id,
        )
        return JsonResponse({"success": True, "queued": True, "message": f"Email queued for delivery to {to_email}"})
    finally:
        db.close()


@csrf_exempt
def email_replies_collection(request):
    """List candidate email replies within 5-day TTL (optionally syncing IMAP) or record a new reply."""
    from datetime import timedelta
    db = _get_db()
    try:
        if request.method == 'GET':
            if request.GET.get("sync") == "1":
                sync_imap_candidate_replies(db)
            cutoff = datetime.utcnow() - timedelta(days=5)
            # Expire notifications older than 5-day TTL
            db.query(CandidateReply).filter(CandidateReply.received_at < cutoff).delete()
            db.commit()
            replies = db.query(CandidateReply).order_by(CandidateReply.is_read.asc(), CandidateReply.received_at.desc()).all()
            unread_count = sum(1 for r in replies if not r.is_read)
            return JsonResponse({
                "unread_count": unread_count,
                "ttl_days": 5,
                "replies": [r.to_dict() for r in replies],
            })

        elif request.method == 'POST':
            body = _json_body(request)
            cand_id = body.get("candidate_id")
            cand = None
            if cand_id:
                cand = db.query(Candidate).options(
                    joinedload(Candidate.resume), joinedload(Candidate.job_description)
                ).filter(Candidate.id == int(cand_id)).first()
            cand_name = body.get("candidate_name") or (cand.resume.candidate_name if cand and cand.resume else "Candidate")
            cand_email = body.get("candidate_email") or (cand.resume.email if cand and cand.resume else "candidate@example.com")
            role_title = body.get("role_title") or (cand.job_description.title if cand and cand.job_description else "Open Position")
            reply = CandidateReply(
                candidate_id=cand.id if cand else None,
                candidate_name=cand_name,
                candidate_email=cand_email,
                role_title=role_title,
                subject=body.get("subject", "Re: Interview & Application Update"),
                body=body.get("body", "Thank you for reaching out! I am available to connect."),
                is_read=False,
            )
            db.add(reply)
            db.commit()
            db.refresh(reply)
            return JsonResponse(reply.to_dict(), status=201)

        return JsonResponse({"detail": "Method not allowed"}, status=405)
    finally:
        db.close()


@csrf_exempt
def email_reply_dismiss(request, reply_id: int):
    """Mark a candidate reply notification as read/handled."""
    if request.method != 'POST':
        return JsonResponse({"detail": "Method not allowed"}, status=405)
    db = _get_db()
    try:
        reply = db.query(CandidateReply).filter(CandidateReply.id == reply_id).first()
        if not reply:
            return JsonResponse({"detail": "Reply not found"}, status=404)
        reply.is_read = True
        db.commit()
        return JsonResponse({"success": True})
    finally:
        db.close()


@csrf_exempt
def email_reply_send(request, reply_id: int):
    """Queue a quick response email directly back to a candidate while retaining conversation history."""
    if request.method != 'POST':
        return JsonResponse({"detail": "Method not allowed"}, status=405)
    body = _json_body(request)
    message = (body.get("message") or "").strip()
    if not message:
        return JsonResponse({"detail": "Reply message cannot be empty"}, status=400)
    db = _get_db()
    try:
        reply = db.query(CandidateReply).filter(CandidateReply.id == reply_id).first()
        if not reply:
            return JsonResponse({"detail": "Reply not found"}, status=404)
        subj = reply.subject if reply.subject.lower().startswith("re:") else f"Re: {reply.subject}"
        reply.recruiter_reply = message
        reply.replied_at = datetime.utcnow()
        reply.is_read = True
        db.commit()
        enqueue_email_notification(reply.candidate_email, subj, message, candidate_id=reply.candidate_id)
        return JsonResponse({"success": True, "queued": True, "message": f"Reply queued for {reply.candidate_email}"})
    finally:
        db.close()


# ─── Interview Questions ────────────────────────────────────────────────────

@csrf_exempt
def interview_questions(request, candidate_id: int):
    """Generate interview questions for candidate."""
    if request.method != 'POST':
        return JsonResponse({"detail": "Method not allowed"}, status=405)

    db = _get_db()
    try:
        candidate = db.query(Candidate).options(
            joinedload(Candidate.resume), joinedload(Candidate.job_description)
        ).filter(Candidate.id == candidate_id).first()

        if not candidate:
            return JsonResponse({"detail": "Candidate not found"}, status=404)
        if not candidate.resume or not candidate.resume.raw_text:
            return JsonResponse({"detail": "Resume raw text not available"}, status=400)

        if not candidate.job_description and candidate.jd_id:
            candidate.job_description = db.query(JobDescription).filter(JobDescription.id == candidate.jd_id).first()

        if candidate.job_description:
            jd_text = (
                f"{candidate.job_description.title}\n"
                f"{candidate.job_description.description}\n"
                f"{candidate.job_description.required_skills or ''}"
            )
        else:
            cand_name = candidate.resume.candidate_name or "Applicant"
            jd_text = f"General Engineering Position for candidate {cand_name}."

        questions = generate_interview_questions(
            resume_text=candidate.resume.raw_text,
            jd_text=jd_text,
            count=5,
        )

        candidate.interview_questions = "\n".join(questions)
        db.commit()

        return JsonResponse({"questions": questions})
    finally:
        db.close()


# ─── Meetings ───────────────────────────────────────────────────────────────

@csrf_exempt
def meetings_by_candidate(request, candidate_id: int):
    """List or schedule meetings for candidate."""
    db = _get_db()
    try:
        candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
        if not candidate:
            return JsonResponse({"detail": "Candidate not found"}, status=404)

        if request.method == 'GET':
            meetings = db.query(Meeting).filter(
                Meeting.candidate_id == candidate_id
            ).order_by(Meeting.scheduled_at.asc()).all()
            data = [MeetingResponse.model_validate(m).model_dump(mode='json') for m in meetings]
            return JsonResponse(data, safe=False)

        elif request.method == 'POST':
            body = _json_body(request)
            scheduled_at = body.get("scheduled_at")
            if scheduled_at and isinstance(scheduled_at, str):
                try:
                    scheduled_at = datetime.fromisoformat(scheduled_at)
                except Exception:
                    pass

            meeting = Meeting(
                candidate_id=candidate_id,
                title=body.get("title", "Interview"),
                meeting_link=body.get("meeting_link"),
                scheduled_at=scheduled_at,
                duration_minutes=body.get("duration_minutes", 45),
                attendees=body.get("attendees"),
                notes=body.get("notes"),
            )
            db.add(meeting)
            db.commit()
            db.refresh(meeting)

            data = MeetingResponse.model_validate(meeting).model_dump(mode='json')
            return JsonResponse(data, status=201)

        return JsonResponse({"detail": "Method not allowed"}, status=405)
    finally:
        db.close()


@csrf_exempt
def meeting_detail(request, meeting_id: int):
    """Update or delete a scheduled meeting."""
    db = _get_db()
    try:
        meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
        if not meeting:
            return JsonResponse({"detail": "Meeting not found"}, status=404)

        if request.method in ('PUT', 'PATCH'):
            body = _json_body(request)
            for k, v in body.items():
                if hasattr(meeting, k) and v is not None:
                    if k == 'scheduled_at' and isinstance(v, str):
                        try:
                            v = datetime.fromisoformat(v)
                        except Exception:
                            pass
                    setattr(meeting, k, v)

            db.commit()
            db.refresh(meeting)
            data = MeetingResponse.model_validate(meeting).model_dump(mode='json')
            return JsonResponse(data)

        elif request.method == 'DELETE':
            db.delete(meeting)
            db.commit()
            return HttpResponse(status=204)

        return JsonResponse({"detail": "Method not allowed"}, status=405)
    finally:
        db.close()


@csrf_exempt
def meetings_collection(request):
    """List all scheduled meetings across candidates with full candidate & JD context, or create a meeting."""
    db = _get_db()
    try:
        if request.method == 'GET':
            meetings = db.query(Meeting).order_by(Meeting.scheduled_at.asc()).all()
            data = []
            for m in meetings:
                cand = db.query(Candidate).options(
                    joinedload(Candidate.resume), joinedload(Candidate.job_description)
                ).filter(Candidate.id == m.candidate_id).first()
                cand_name = cand.resume.candidate_name if (cand and cand.resume and cand.resume.candidate_name) else (f"Candidate #{m.candidate_id}" if m.candidate_id else "Unknown Candidate")
                cand_email = cand.resume.email if (cand and cand.resume) else (m.attendees or "")
                cand_role = cand.job_description.title if (cand and cand.job_description) else "Open Requisition"
                cand_score = cand.similarity_score if cand else None
                cand_status = cand.status if cand else "Interview"
                resume_id = cand.resume_id if cand else None

                data.append({
                    "id": m.id,
                    "candidate_id": m.candidate_id,
                    "candidate_name": cand_name,
                    "candidate_email": cand_email,
                    "candidate_role": cand_role,
                    "candidate_score": cand_score,
                    "candidate_status": cand_status,
                    "resume_id": resume_id,
                    "title": m.title or f"Technical Interview: {cand_name}",
                    "meeting_link": m.meeting_link,
                    "scheduled_at": m.scheduled_at.isoformat() if m.scheduled_at else None,
                    "duration_minutes": m.duration_minutes or 45,
                    "attendees": m.attendees,
                    "notes": m.notes,
                    "created_at": m.created_at.isoformat() if m.created_at else None,
                })
            return JsonResponse(data, safe=False)

        elif request.method == 'POST':
            body = _json_body(request)
            candidate_id = body.get("candidate_id")
            scheduled_at = body.get("scheduled_at")
            if scheduled_at and isinstance(scheduled_at, str):
                try:
                    scheduled_at = datetime.fromisoformat(scheduled_at)
                except Exception:
                    pass

            cand = db.query(Candidate).options(joinedload(Candidate.resume)).filter(Candidate.id == candidate_id).first() if candidate_id else None
            attendee_email = body.get("attendees") or (cand.resume.email if cand and cand.resume else "candidate@example.com")
            cand_name = cand.resume.candidate_name if cand and cand.resume else f"Candidate #{candidate_id}"
            
            meeting_link = body.get("meeting_link") or f"https://meet.google.com/int-{candidate_id or 'slot'}-sched"

            meeting = Meeting(
                candidate_id=candidate_id,
                title=body.get("title") or f"Technical Interview: {cand_name}",
                meeting_link=meeting_link,
                scheduled_at=scheduled_at,
                duration_minutes=body.get("duration_minutes", 45),
                attendees=attendee_email,
                notes=body.get("notes"),
            )
            db.add(meeting)
            
            if cand:
                cand.status = "Interview"
                cand.scheduled_date = scheduled_at
                cand.meeting_link = meeting_link
                
            db.commit()
            db.refresh(meeting)
            return JsonResponse({"success": True, "id": meeting.id}, status=201)

        return JsonResponse({"detail": "Method not allowed"}, status=405)
    finally:
        db.close()


@csrf_exempt
def meetings_reschedule_day(request):
    """Shift all meetings on `from_date` (YYYY-MM-DD) to `to_date` (YYYY-MM-DD) and notify candidates."""
    if request.method != 'POST':
        return JsonResponse({"detail": "Method not allowed"}, status=405)
    body = _json_body(request)
    from_date_str = (body.get("from_date") or "").strip()[:10]
    to_date_str = (body.get("to_date") or "").strip()[:10]
    send_email = bool(body.get("send_email", True))
    if not from_date_str or not to_date_str:
        return JsonResponse({"detail": "Both from_date and to_date are required"}, status=400)
    try:
        from datetime import date as _date
        target_date = _date.fromisoformat(to_date_str)
    except Exception:
        return JsonResponse({"detail": "Invalid date format (expected YYYY-MM-DD)"}, status=400)

    db = _get_db()
    try:
        all_meetings = db.query(Meeting).all()
        shifted = []
        emails_sent = 0
        for m in all_meetings:
            if not m.scheduled_at:
                continue
            cur_dt = m.scheduled_at
            if cur_dt.strftime("%Y-%m-%d") != from_date_str:
                continue
            new_dt = cur_dt.replace(year=target_date.year, month=target_date.month, day=target_date.day)
            m.scheduled_at = new_dt
            cand = db.query(Candidate).options(
                joinedload(Candidate.resume), joinedload(Candidate.job_description)
            ).filter(Candidate.id == m.candidate_id).first()
            if cand:
                cand.scheduled_date = new_dt
                db.add(RecruitmentStage(
                    candidate_id=cand.id,
                    stage="Interview Rescheduled",
                    scheduled_date=new_dt,
                    notes=f"Rescheduled from {from_date_str} to {to_date_str} at {new_dt.strftime('%H:%M')}.",
                ))
                if send_email and cand.resume and cand.resume.email:
                    cand_name = cand.resume.candidate_name or "Candidate"
                    role_title = cand.job_description.title if cand.job_description else "Open Position"
                    subj = f"Interview Rescheduled: {m.title} — {role_title}"
                    msg_body = (
                        f"Hi {cand_name},\n\n"
                        f"Your scheduled meeting ({m.title}) for the {role_title} position has been moved from {from_date_str} "
                        f"to {to_date_str} at {new_dt.strftime('%H:%M')}.\n"
                        + (f"Meeting link: {m.meeting_link}\n\n" if m.meeting_link else "\n")
                        + "Please let us know if you need any adjustment.\n\nBest regards,\nRecruitment Team"
                    )
                    enqueue_email_notification(cand.resume.email, subj, msg_body, candidate_id=cand.id)
                    cand.email_status = "Queued"
                    emails_sent += 1
            shifted.append(m.id)
        db.commit()
        return JsonResponse({
            "success": True,
            "moved_count": len(shifted),
            "emails_sent": emails_sent,
            "from_date": from_date_str,
            "to_date": to_date_str,
        })
    finally:
        db.close()


# ─── AI Agent ───────────────────────────────────────────────────────────────

@csrf_exempt
def agent_execute_view(request):
    """Execute AI agent natural language instruction."""
    if request.method != 'POST':
        return JsonResponse({"detail": "Method not allowed"}, status=405)

    body = _json_body(request)
    instruction = body.get("instruction", "").strip()
    history = body.get("history", [])
    if not instruction:
        return JsonResponse({"detail": "Missing instruction"}, status=400)

    db = _get_db()
    try:
        result = execute_agent(instruction, db, history=history)
        return JsonResponse({
            "success": result.get("success", True),
            "summary": result.get("summary", ""),
            "actions": result.get("actions", []),
            "iterations": result.get("iterations", 0),
            "shortlisted_candidates": result.get("shortlisted_candidates", []),
            "options": result.get("options", []),
        })
    except Exception as e:
        return JsonResponse({"detail": f"Agent execution failed: {str(e)}"}, status=500)
    finally:
        db.close()


@csrf_exempt
def agent_pipeline_view(request, jd_id: int):
    """Run recruitment pipeline for a JD."""
    if request.method != 'POST':
        return JsonResponse({"detail": "Method not allowed"}, status=405)

    db = _get_db()
    try:
        result = execute_pipeline(jd_id, db)
        return JsonResponse({
            "success": result.get("success", True),
            "jd_id": jd_id,
            "summary": result.get("summary"),
            "steps": result.get("steps", []),
            "error": result.get("error"),
        })
    except ValueError as e:
        return JsonResponse({"detail": str(e)}, status=404)
    except Exception as e:
        return JsonResponse({"detail": f"Pipeline execution failed: {str(e)}"}, status=500)
    finally:
        db.close()


def agent_tools_view(request):
    """List available AI Agent tools."""
    tools_summary = []
    for tool in AGENT_TOOLS:
        func = tool.get("function", tool)
        tools_summary.append({
            "name": func["name"],
            "description": func["description"],
            "parameters": list(func.get("parameters", {}).get("properties", {}).keys()),
        })
    return JsonResponse({"total_tools": len(tools_summary), "tools": tools_summary})


# ─── Celery Task Status ─────────────────────────────────────────────────────

def celery_task_status(request, task_id: str):
    """Query background Celery task status."""
    from celery.result import AsyncResult
    result = AsyncResult(task_id)
    response_data = {
        "task_id": task_id,
        "status": result.status,
        "ready": result.ready(),
        "successful": result.successful() if result.ready() else None,
        "result": result.result if result.ready() else None,
    }
    return JsonResponse(response_data)


@csrf_exempt
def resume_file_download(request, resume_id: int):
    """Serve or download original uploaded resume file."""
    from django.http import FileResponse
    db = _get_db()
    try:
        resume = db.query(Resume).filter(Resume.id == resume_id).first()
        if not resume or not resume.file_path or not os.path.exists(resume.file_path):
            return JsonResponse({"detail": "Resume file not found on disk"}, status=404)

        filename = os.path.basename(resume.file_path)
        content_type = 'application/pdf' if filename.lower().endswith('.pdf') else 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        response = FileResponse(open(resume.file_path, 'rb'), content_type=content_type)
        response['Content-Disposition'] = f'inline; filename="{filename}"'
        return response
    finally:
        db.close()


# ─── Agent Chat History & Error Reports ─────────────────────────────────────

@csrf_exempt
def agent_sessions_collection(request):
    """List saved agent chat sessions (GET) or create/update a session (POST)."""
    db = _get_db()
    try:
        if request.method == 'GET':
            sessions = db.query(AgentChatSession).order_by(AgentChatSession.updated_at.desc()).limit(50).all()
            out = []
            for s in sessions:
                try:
                    msgs = json.loads(s.messages_json or '[]')
                except Exception:
                    msgs = []
                out.append({
                    'id': s.id,
                    'title': s.title or 'New conversation',
                    'message_count': len(msgs),
                    'updated_at': s.updated_at.isoformat() if s.updated_at else None,
                })
            return JsonResponse({'sessions': out})

        if request.method == 'POST':
            data = _json_body(request)
            sid = data.get('session_id')
            messages = data.get('messages') or []
            title = (data.get('title') or '').strip()
            if not title:
                first_user = next((m.get('text', '') for m in messages if m.get('role') == 'user' and m.get('text')), '')
                title = (first_user[:58] + '…') if len(first_user) > 58 else (first_user or 'New conversation')

            session_obj = db.query(AgentChatSession).filter(AgentChatSession.id == int(sid)).first() if sid else None
            if session_obj:
                session_obj.title = title
                session_obj.messages_json = json.dumps(messages, default=str)
                session_obj.updated_at = datetime.utcnow()
            else:
                session_obj = AgentChatSession(
                    title=title,
                    messages_json=json.dumps(messages, default=str),
                )
                db.add(session_obj)
            db.commit()
            db.refresh(session_obj)
            return JsonResponse({
                'id': session_obj.id,
                'title': session_obj.title,
                'messages': messages,
                'updated_at': session_obj.updated_at.isoformat() if session_obj.updated_at else None,
            })

        return JsonResponse({'detail': 'Method not allowed'}, status=405)
    finally:
        db.close()


@csrf_exempt
def agent_session_detail(request, session_id: int):
    """Fetch (GET) or delete (DELETE) a specific saved agent chat session."""
    db = _get_db()
    try:
        session_obj = db.query(AgentChatSession).filter(AgentChatSession.id == session_id).first()
        if not session_obj:
            return JsonResponse({'detail': 'Chat session not found'}, status=404)

        if request.method == 'GET':
            try:
                msgs = json.loads(session_obj.messages_json or '[]')
            except Exception:
                msgs = []
            return JsonResponse({
                'id': session_obj.id,
                'title': session_obj.title,
                'messages': msgs,
                'updated_at': session_obj.updated_at.isoformat() if session_obj.updated_at else None,
            })

        if request.method == 'DELETE':
            db.delete(session_obj)
            db.commit()
            return JsonResponse({'success': True})

        return JsonResponse({'detail': 'Method not allowed'}, status=405)
    finally:
        db.close()


@csrf_exempt
def agent_reports_collection(request):
    """List reported platform errors (GET) or save a new error report with full chat history (POST)."""
    db = _get_db()
    try:
        if request.method == 'GET':
            reports = db.query(PlatformErrorReport).order_by(PlatformErrorReport.created_at.desc()).limit(100).all()
            out = []
            for r in reports:
                try:
                    hist = json.loads(r.chat_history_json or '[]')
                except Exception:
                    hist = []
                out.append({
                    'id': r.id,
                    'session_id': r.session_id,
                    'reported_message': r.reported_message,
                    'chat_history': hist,
                    'note': r.note,
                    'status': r.status,
                    'created_at': r.created_at.isoformat() if r.created_at else None,
                })
            return JsonResponse({'reports': out})

        if request.method == 'POST':
            data = _json_body(request)
            reported_msg = (data.get('reported_message') or '').strip()
            chat_history = data.get('chat_history') or []
            if not reported_msg and not chat_history:
                return JsonResponse({'detail': 'Missing reported_message or chat_history'}, status=400)
            rep = PlatformErrorReport(
                session_id=int(data['session_id']) if data.get('session_id') else None,
                reported_message=reported_msg or '(full chat report)',
                chat_history_json=json.dumps(chat_history, default=str),
                note=(data.get('note') or '').strip() or None,
                status='open',
            )
            db.add(rep)
            db.commit()
            db.refresh(rep)
            return JsonResponse({'success': True, 'report_id': rep.id, 'status': rep.status}, status=201)

        return JsonResponse({'detail': 'Method not allowed'}, status=405)
    finally:
        db.close()


