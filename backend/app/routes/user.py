from fastapi import APIRouter, HTTPException, Depends
from app.models.db_models import *
from app.models.schemas import *

router = APIRouter()


# 1. Создать нового клиента
@router.post("/v1/clients", response_model=ClientResponse)
def create_client(payload: ClientCreateRequest, db: Session = Depends(get_db)):
    existing = db.query(Client).filter(Client.id == payload.id).first()
    if existing:
        return existing  # идемпотентная регистрация
    client = Client(id=payload.id, created_at=now())
    db.add(client)
    db.commit()
    db.refresh(client)
    return client


# 2. Получить клиента по ID
@router.get("/v1/clients/{client_id}", response_model=ClientResponse)
def get_client(client_id: str, db: Session = Depends(get_db)):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


# 3. Удалить клиента (опционально)
@router.delete("/v1/clients/{client_id}")
def delete_client(client_id: str, db: Session = Depends(get_db)):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    db.delete(client)
    db.commit()
    return {"status": "deleted", "client_id": client_id}
