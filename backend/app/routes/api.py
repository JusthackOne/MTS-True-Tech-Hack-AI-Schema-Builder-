from fastapi import APIRouter
from app.routes import chat, folder, user, workflow

api_router = APIRouter()

api_router.include_router(chat.router, prefix="/chat", tags=["chat"])
api_router.include_router(workflow.router, prefix="/workflow", tags=["workflow"])
api_router.include_router(folder.router, prefix="/folder", tags=["folder"])
api_router.include_router(user.router, prefix="/user", tags=["user"])
