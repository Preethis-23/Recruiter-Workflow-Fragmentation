from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from recruiter_workflow.database import Base


class CandidateReply(Base):
    __tablename__ = "candidate_replies"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    candidate_id = Column(Integer, ForeignKey("candidates.id", ondelete="CASCADE"), nullable=True, index=True)
    candidate_name = Column(String(255), nullable=False)
    candidate_email = Column(String(255), nullable=False)
    role_title = Column(String(255), nullable=True)
    subject = Column(String(500), nullable=False)
    body = Column(Text, nullable=False)
    recruiter_reply = Column(Text, nullable=True)
    replied_at = Column(DateTime(timezone=True), nullable=True)
    message_uid = Column(String(255), nullable=True, index=True)
    is_read = Column(Boolean, default=False, nullable=False)
    received_at = Column(DateTime(timezone=True), server_default=func.now())

    candidate = relationship("Candidate", backref="replies")

    def to_dict(self) -> dict:
        from recruiter_workflow.services.email_service import clean_reply_body
        return {
            "id": self.id,
            "candidate_id": self.candidate_id,
            "candidate_name": self.candidate_name,
            "candidate_email": self.candidate_email,
            "role_title": self.role_title or "Open Position",
            "subject": self.subject,
            "body": clean_reply_body(self.body),
            "recruiter_reply": self.recruiter_reply,
            "replied_at": self.replied_at.isoformat() if self.replied_at else None,
            "is_read": bool(self.is_read),
            "received_at": self.received_at.isoformat() if self.received_at else None,
        }
