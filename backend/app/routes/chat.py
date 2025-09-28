from fastapi import APIRouter, HTTPException, Depends
from app.models.db_models import (
    SessionLocal,
    Session,
    get_db,
    WorkflowDefinition,
    gen_uuid,
    now,
    Chat,
    ChatMessage,
    WorkflowRevision,
)
from app.models.schemas import (
    ChatCreateRequest,
    ChatCreateResponse,
    MessageOut,
    MessageToLLM,
)
from typing import List
from app.services.llm_service import ask_gpt
import jsonpatch
import json

router = APIRouter()


# создать чат и workflow
@router.post("/v1/folders/{folder_id}/chats", response_model=ChatCreateResponse)
def create_chat_and_workflow(
    folder_id: str, payload: ChatCreateRequest, db: Session = Depends(get_db)
):
    # Создание чата
    new_chat = Chat(
        id=gen_uuid(),
        folder_id=folder_id,
        title=payload.title,
        is_archived=False,
        created_at=now(),
        updated_at=now(),
    )
    db.add(new_chat)
    db.flush()  # Получаем ID, не делая коммит

    # Создание пустой workflow-схемы
    new_workflow = WorkflowDefinition(
        id=gen_uuid(),
        chat_id=new_chat.id,
        name=payload.title,
        description="",
        current_version=0,
        specification={},
        compiled={},
        updated_at=now(),
    )
    db.add(new_workflow)
    db.commit()

    return {"chat_id": new_chat.id, "workflow_id": new_workflow.id}


# POST: отправка сообщения в чат (mock-поведение GPT)
@router.post("/v1/chats/{chat_id}/new_message")
def send_message_to_llm(
    chat_id: str, payload: MessageToLLM, db: Session = Depends(get_db)
):
    user_msg = ChatMessage(
        id=gen_uuid(),
        chat_id=chat_id,
        role="user",
        content=payload.message,
        created_at=now(),
    )
    db.add(user_msg)

    workflow = (
        db.query(WorkflowDefinition)
        .filter(WorkflowDefinition.chat_id == chat_id)
        .first()
    )
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    current_spec = workflow.specification or {}

    messages = (
        db.query(ChatMessage)
        .filter(ChatMessage.chat_id == chat_id)
        .order_by(ChatMessage.created_at.desc())
        .limit(5)
        .all()
    )
    history = [{"role": m.role, "content": m.content} for m in reversed(messages)]

    with open("promt.txt", encoding="utf-8") as f:
        system_prompt = f.read()

    schema_json = json.dumps(current_spec, indent=2, ensure_ascii=False)
    full_prompt = [
        {"role": "system", "content": system_prompt},
        {"role": "system", "content": f"Текущая схема:\n{schema_json}"},
        *history,
        {"role": "user", "content": payload.message},
    ]

    try:
        gpt_response = ask_gpt(messages=full_prompt)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Ошибка GPT: {str(e)}")

    try:
        patch = gpt_response.get("patch")
        title = gpt_response.get("title", "Обновление от GPT")
        comment = gpt_response.get("comment", "Изменения применены.")
        is_patched = gpt_response.get("isPatched", False)

        if not isinstance(patch, list):
            raise ValueError("Поле 'patch' отсутствует или не является массивом")

        # 🔧 Подготовка вложенных структур перед применением patch
        current_spec = prepare_spec_for_patch(current_spec, patch)

        # Теперь патч безопасен
        patch_obj = jsonpatch.JsonPatch(patch)

        new_spec = patch_obj.apply(current_spec)

        workflow.specification = new_spec
        workflow.updated_at = now()
        if workflow.current_version is None:
            workflow.current_version = 0

        new_version = workflow.current_version + 1
        workflow.current_version = new_version

        revision = WorkflowRevision(
            workflow_id=workflow.id,
            version=new_version,
            patch_format="jsonpatch",
            patch_body=patch,
            changed_paths=[op["path"] for op in patch if "path" in op],
            author_client=payload.client_id,
            comment=title,
            created_at=now(),
        )
        db.add(revision)

        db.add(workflow)
        assistant_msg = ChatMessage(
            id=gen_uuid(),
            chat_id=chat_id,
            role="assistant",
            content=gpt_response.get("comment", "Сохранено."),
            created_at=now(),
        )
        db.add(assistant_msg)

        db.commit()
        db.refresh(workflow)

        return {
            "id": assistant_msg.id,
            "isPatched": is_patched,
            "comment": comment,
        }

    except Exception as e:
        print("❌ Ошибка при сохранении:", e)

        # Ветка с пояснением/уточнением от GPT
        assistant_msg = ChatMessage(
            id=gen_uuid(),
            chat_id=chat_id,
            role="assistant",
            content=gpt_response.get("comment", "Не сохранено."),
            created_at=now(),
        )
        db.add(assistant_msg)
        db.commit()

        return {
            "id": assistant_msg.id,
            "isPatched": False,
            "comment": gpt_response.get("comment", "Нужны уточнения."),
        }


@router.get("/v1/chats/{chat_id}/messages", response_model=List[MessageOut])
def get_chat_messages(chat_id: str, db: Session = Depends(lambda: SessionLocal())):
    messages = (
        db.query(ChatMessage)
        .filter(ChatMessage.chat_id == chat_id)
        .order_by(ChatMessage.created_at.asc())
        .all()
    )
    return messages

def prepare_spec_for_patch(spec: dict, patch: list):
    """
    Создаёт промежуточные ключи и заменяет 'replace' на 'add', если путь отсутствует.
    """
    for op in patch:
        path_parts = op["path"].strip("/").split("/")
        current = spec

        # обработка промежуточных ключей
        for i, key in enumerate(path_parts[:-1]):
            if isinstance(current, dict):
                if key not in current:
                    current[key] = {}
                current = current[key]
            else:
                break

        # логика замены replace → add
        if (
            op["op"] == "replace"
            and isinstance(current, dict)
            and path_parts[-1] not in current
        ):
            op["op"] = "add"

    return spec
