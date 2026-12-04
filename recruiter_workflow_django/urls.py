from django.urls import path
from . import views

urlpatterns = [
    # Job Descriptions
    path('jds/', views.jds_collection, name='jds_collection'),
    path('jds/<int:jd_id>', views.jd_detail, name='jd_detail'),
    path('jds/<int:jd_id>/', views.jd_detail, name='jd_detail_slash'),

    # Resumes
    path('resumes/', views.resumes_collection, name='resumes_collection'),
    path('resumes/<int:resume_id>', views.resume_detail, name='resume_detail'),
    path('resumes/<int:resume_id>/', views.resume_detail, name='resume_detail_slash'),
    path('resumes/<int:resume_id>/file', views.resume_file_download, name='resume_file_download'),
    path('resumes/<int:resume_id>/file/', views.resume_file_download, name='resume_file_download_slash'),
    path('resumes/upload', views.resume_upload, name='resume_upload'),
    path('resumes/upload/', views.resume_upload, name='resume_upload_slash'),
    path('resumes/upload-path', views.resume_upload_path, name='resume_upload_path'),
    path('resumes/upload-path/', views.resume_upload_path, name='resume_upload_path_slash'),

    # Candidates
    path('candidates/', views.candidates_collection, name='candidates_collection'),
    path('candidates/<int:candidate_id>', views.candidate_detail, name='candidate_detail'),
    path('candidates/<int:candidate_id>/', views.candidate_detail, name='candidate_detail_slash'),
    path('candidates/<int:candidate_id>/status', views.candidate_status_update, name='candidate_status_update'),
    path('candidates/<int:candidate_id>/notes', views.candidate_notes_update, name='candidate_notes_update'),
    path('candidates/batch-decision', views.candidate_batch_decision, name='candidate_batch_decision'),
    path('candidates/batch-decision/', views.candidate_batch_decision, name='candidate_batch_decision_slash'),
    path('candidates/rank/<int:jd_id>', views.candidate_rank, name='candidate_rank'),
    path('candidates/rank/<int:jd_id>/', views.candidate_rank, name='candidate_rank_slash'),
    path('candidates/<int:candidate_id>/summary', views.candidate_summary, name='candidate_summary'),
    path('candidates/<int:candidate_id>/summary/', views.candidate_summary, name='candidate_summary_slash'),
    path('candidates/suggest-role', views.candidate_suggest_role, name='candidate_suggest_role'),
    path('candidates/suggest-role/', views.candidate_suggest_role, name='candidate_suggest_role_slash'),

    # Stages
    path('stages/candidate/<int:candidate_id>', views.stages_by_candidate, name='stages_by_candidate'),
    path('stages/candidate/<int:candidate_id>/', views.stages_by_candidate, name='stages_by_candidate_slash'),
    path('stages/<int:stage_id>', views.stage_detail, name='stage_detail'),
    path('stages/<int:stage_id>/', views.stage_detail, name='stage_detail_slash'),

    # Email
    path('email/generate', views.email_generate, name='email_generate'),
    path('email/generate/', views.email_generate, name='email_generate_slash'),
    path('email/send', views.email_send, name='email_send'),
    path('email/send/', views.email_send, name='email_send_slash'),
    path('email/replies', views.email_replies_collection, name='email_replies'),
    path('email/replies/', views.email_replies_collection, name='email_replies_slash'),
    path('email/replies/<int:reply_id>/dismiss', views.email_reply_dismiss, name='email_reply_dismiss'),
    path('email/replies/<int:reply_id>/reply', views.email_reply_send, name='email_reply_send'),

    # Interview Questions
    path('interview/questions/<int:candidate_id>', views.interview_questions, name='interview_questions'),
    path('interview/questions/<int:candidate_id>/', views.interview_questions, name='interview_questions_slash'),
    path('candidates/<int:candidate_id>/interview-questions', views.interview_questions, name='candidate_interview_questions'),
    path('candidates/<int:candidate_id>/interview-questions/', views.interview_questions, name='candidate_interview_questions_slash'),

    # Meetings
    path('meetings/', views.meetings_collection, name='meetings_collection'),
    path('meetings', views.meetings_collection, name='meetings_collection_noslash'),
    path('meetings/reschedule-day', views.meetings_reschedule_day, name='meetings_reschedule_day'),
    path('meetings/reschedule-day/', views.meetings_reschedule_day, name='meetings_reschedule_day_slash'),
    path('meetings/candidate/<int:candidate_id>', views.meetings_by_candidate, name='meetings_by_candidate'),
    path('meetings/candidate/<int:candidate_id>/', views.meetings_by_candidate, name='meetings_by_candidate_slash'),
    path('meetings/<int:meeting_id>', views.meeting_detail, name='meeting_detail'),
    path('meetings/<int:meeting_id>/', views.meeting_detail, name='meeting_detail_slash'),

    # AI Agent
    path('agent/execute', views.agent_execute_view, name='agent_execute'),
    path('agent/execute/', views.agent_execute_view, name='agent_execute_slash'),
    path('agent/pipeline/<int:jd_id>', views.agent_pipeline_view, name='agent_pipeline'),
    path('agent/pipeline/<int:jd_id>/', views.agent_pipeline_view, name='agent_pipeline_slash'),
    path('agent/tools', views.agent_tools_view, name='agent_tools'),
    path('agent/tools/', views.agent_tools_view, name='agent_tools_slash'),
    path('agent/sessions', views.agent_sessions_collection, name='agent_sessions'),
    path('agent/sessions/', views.agent_sessions_collection, name='agent_sessions_slash'),
    path('agent/sessions/<int:session_id>', views.agent_session_detail, name='agent_session_detail'),
    path('agent/sessions/<int:session_id>/', views.agent_session_detail, name='agent_session_detail_slash'),
    path('agent/reports', views.agent_reports_collection, name='agent_reports'),
    path('agent/reports/', views.agent_reports_collection, name='agent_reports_slash'),

    # Tasks (Celery Status)
    path('tasks/<str:task_id>', views.celery_task_status, name='celery_task_status'),
    path('tasks/<str:task_id>/', views.celery_task_status, name='celery_task_status_slash'),
]
