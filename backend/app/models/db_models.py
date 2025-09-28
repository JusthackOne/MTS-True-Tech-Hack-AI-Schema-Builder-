from sqlalchemy import (
    Column,
    String,
    Integer,
    Boolean,
    ForeignKey,
    DateTime,
    Text,
    JSON,
)
from sqlalchemy.dialects.sqlite import JSON as SQLiteJSON
import uuid
import datetime
from app.core.config import Base
from app.core.config import SessionLocal
from sqlalchemy.orm import Session


def now():
    return datetime.datetime.utcnow()


def gen_uuid():
    return str(uuid.uuid4())


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class Client(Base):
    __tablename__ = "client"
    id = Column(String, primary_key=True, default=gen_uuid)
    created_at = Column(DateTime, default=now)


class Folder(Base):
    __tablename__ = "folder"
    id = Column(String, primary_key=True, default=gen_uuid)
    client_id = Column(String, ForeignKey("client.id"))
    name = Column(Text)
    description = Column(Text)
    created_at = Column(DateTime, default=now)
    updated_at = Column(DateTime)


class Chat(Base):
    __tablename__ = "chat"
    id = Column(String, primary_key=True, default=gen_uuid)
    folder_id = Column(String, ForeignKey("folder.id", ondelete="CASCADE"))
    title = Column(Text)
    is_archived = Column(Boolean, default=False)
    created_at = Column(DateTime, default=now)
    updated_at = Column(DateTime)


class ChatMessage(Base):
    __tablename__ = "chat_message"

    id = Column(String, primary_key=True, default=gen_uuid)
    chat_id = Column(String, ForeignKey("chat.id", ondelete="CASCADE"))
    role = Column(String)  # 'user', 'assistant', 'system'
    content = Column(Text)
    # schema_id = Column(String, nullable=True)
    # version = Column(Integer, nullable=True)
    patch_id = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=now)


class WorkflowDefinition(Base):
    __tablename__ = "workflow_definition"
    id = Column(String, primary_key=True, default=gen_uuid)
    chat_id = Column(String, ForeignKey("chat.id", ondelete="CASCADE"), unique=True)
    name = Column(Text)
    description = Column(Text)
    current_version = Column(Integer, default=0)
    specification = Column(SQLiteJSON)
    compiled = Column(SQLiteJSON)
    updated_at = Column(DateTime)


class WorkflowRevision(Base):
    __tablename__ = "workflow_revision"
    id = Column(Integer, primary_key=True, autoincrement=True)
    workflow_id = Column(
        String, ForeignKey("workflow_definition.id", ondelete="CASCADE")
    )
    version = Column(Integer)
    patch_format = Column(Text)  # merge / jsonpatch
    patch_body = Column(SQLiteJSON)
    changed_paths = Column(SQLiteJSON)  # Храним список строк
    author_client = Column(String)
    comment = Column(Text)
    created_at = Column(DateTime, default=now)


class JsonSchema(Base):
    __tablename__ = "json_schema"
    id = Column(String, primary_key=True, default=gen_uuid)
    workflow_id = Column(
        String, ForeignKey("workflow_definition.id", ondelete="CASCADE")
    )
    version = Column(Integer)
    name = Column(Text)
    schema_body = Column(SQLiteJSON)
    created_at = Column(DateTime, default=now)


class IntegrationEventLog(Base):
    __tablename__ = "integration_event_log"
    id = Column(String, primary_key=True, default=gen_uuid)
    workflow_id = Column(String)
    client_id = Column(String)
    event_type = Column(Text)
    payload = Column(SQLiteJSON)
    created_at = Column(DateTime, default=now)
