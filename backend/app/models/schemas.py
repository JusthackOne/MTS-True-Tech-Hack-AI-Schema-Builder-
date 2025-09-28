import datetime

from pydantic import BaseModel, Field
from typing import Dict, List, Optional, Union


class ChatCreateRequest(BaseModel):
    title: str


class ChatCreateResponse(BaseModel):
    chat_id: str
    workflow_id: str


class SchemaGenerateRequest(BaseModel):
    description: str
    additional_context: Optional[str] = None


class SchemaEditRequest(BaseModel):
    schema_content: str
    user_request: str


class WorkflowOut(BaseModel):
    workflow_id: str
    version: int
    specification: dict
    updated_at: datetime.datetime

    class Config:
        orm_mode = True


class RevisionOut(BaseModel):
    workflow_id: str
    version: int
    patch_format: str
    patch_body: Union[Dict, List[Dict]]
    changed_paths: Optional[List[str]] = None
    author_client: Optional[str] = None
    comment: Optional[str] = None
    created_at: datetime.datetime

    class Config:
        from_attributes = True


class PatchRequest(BaseModel):
    base_version: int
    patch_format: str
    patch: Union[Dict, List[Dict]]
    comment: str
    author_client: str


class DiffResponse(BaseModel):
    from_version: int
    to_version: int
    diff_format: str
    diff: List[dict]
    changed_paths: List[str]


class MessageToLLM(BaseModel):
    message: str
    client_id: str


class MessageOut(BaseModel):
    id: str
    role: str
    content: str

    patch_id: Optional[int]
    created_at: datetime.datetime

    class Config:
        orm_mode = True


# Pydantic schemas
class FolderCreateRequest(BaseModel):
    client_id: str
    name: str
    description: Optional[str] = None


class FolderUpdateRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None


class FolderResponse(BaseModel):
    id: str
    client_id: str
    name: str
    description: Optional[str]
    created_at: datetime.datetime
    updated_at: Optional[datetime.datetime]

    class Config:
        orm_mode = True


class ChatOut(BaseModel):
    id: str
    title: str
    is_archived: bool
    created_at: datetime.datetime
    updated_at: datetime.datetime

    class Config:
        from_attributes = True


class ClientCreateRequest(BaseModel):
    id: str


class ClientResponse(BaseModel):
    id: str
    created_at: datetime.datetime

    class Config:
        orm_mode = True
