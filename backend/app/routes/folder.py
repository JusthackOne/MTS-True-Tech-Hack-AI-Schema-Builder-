from fastapi import APIRouter, HTTPException, Depends
from app.models.db_models import *
from app.models.schemas import *
from typing import List, Optional

router = APIRouter()


# 1. Создание новой папки
@router.post("/v1/folders", response_model=FolderResponse)
def create_folder(payload: FolderCreateRequest, db: Session = Depends(get_db)):
    folder = Folder(
        id=gen_uuid(),
        client_id=payload.client_id,
        name=payload.name,
        description=payload.description,
        created_at=now(),
        updated_at=now(),
    )
    db.add(folder)
    db.commit()
    db.refresh(folder)
    return folder


# 2. Получить все папки клиента
@router.get("/v1/folders", response_model=List[FolderResponse])
def get_all_folders(client_id: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(Folder)
    if client_id:
        query = query.filter(Folder.client_id == client_id)
    return query.order_by(Folder.created_at.desc()).all()


# 3. Обновить папку
@router.patch("/v1/folders/{folder_id}", response_model=FolderResponse)
def update_folder(
    folder_id: str, data: FolderUpdateRequest, db: Session = Depends(get_db)
):
    folder = db.query(Folder).filter(Folder.id == folder_id).first()
    if not folder:
        raise HTTPException(status_code=404, detail="Folder not found")
    if data.name:
        folder.name = data.name
    if data.description:
        folder.description = data.description
    folder.updated_at = now()
    db.commit()
    db.refresh(folder)
    return folder


# 4. Удалить папку
@router.delete("/v1/folders/{folder_id}")
def delete_folder(folder_id: str, db: Session = Depends(get_db)):
    folder = db.query(Folder).filter(Folder.id == folder_id).first()
    if not folder:
        raise HTTPException(status_code=404, detail="Folder not found")
    db.delete(folder)
    db.commit()
    return {"status": "deleted", "folder_id": folder_id}


@router.get("/v1/folders/{folder_id}/chats", response_model=List[ChatOut])
def get_chats_by_folder(folder_id: str, db: Session = Depends(get_db)):
    folder = db.query(Folder).filter(Folder.id == folder_id).first()
    if not folder:
        raise HTTPException(status_code=404, detail="Folder not found")

    chats = (
        db.query(Chat)
        .filter(Chat.folder_id == folder_id)
        .order_by(Chat.created_at.asc())
        .all()
    )
    return chats
