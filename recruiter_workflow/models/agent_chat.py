from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime
from recruiter_workflow.database import Base


class AgentChatSession(Base):
    """Persisted Agent Console chat session (ChatGPT-style history)."""

    __tablename__ = "agent_chat_sessions"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False, default="New conversation")
    messages_json = Column(Text, nullable=False, default="[]")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class PlatformErrorReport(Base):
    """Recruiter-reported agent reply + full chat history for developer review."""

    __tablename__ = "platform_error_reports"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, nullable=True, index=True)
    reported_message = Column(Text, nullable=False)
    chat_history_json = Column(Text, nullable=False, default="[]")
    note = Column(Text, nullable=True)
    status = Column(String(50), default="open")
    created_at = Column(DateTime, default=datetime.utcnow)
