from fastapi import FastAPI
from app.core.config import settings
from app.core.security import setup_cors
from app.routes.api import api_router
from app.core.config import engine
from app.models.db_models import Base
from app.routes import workflow


app = FastAPI(
    title="AI JSON Schema Generator",
    description="API for generating and editing JSON schemas with LLM assistance",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# Настройка CORS
setup_cors(app)

# Подключение роутов
app.include_router(api_router, prefix="/api")

app.include_router(workflow.router, prefix="/workflow")


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)


@app.get("/")
def read_root():
    return {"message": "AI JSON Schema Generator API is running"}
