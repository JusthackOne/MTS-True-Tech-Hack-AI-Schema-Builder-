from pydantic_settings import BaseSettings
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()


class Settings(BaseSettings):
    app_name: str = "AI JSON Schema Generator"
    debug: bool = False
    MTS_GPT_SECRET: str

    class Config:
        env_file = "../.env"


settings = Settings(MTS_GPT_SECRET=str(os.environ.get("MTS_GPT_SECRET")))


BASE_DIR = Path(__file__).resolve().parent.parent
os.makedirs(BASE_DIR, exist_ok=True)

DATABASE_URL = f"sqlite:///{BASE_DIR / 'db.sqlite3'}"

# локально
# DATABASE_URL = "sqlite:///./db.sqlite3"

# # для сборки докера
# DATABASE_URL = os.environ.get("DATABASE_URL", "sqlite:////app/data/db.sqlite3")
# команды:
# docker build -t my-fastapi-app . --no-cache
# docker run -d -p 8000:8000  my-fastapi-app


# echo=True — показывает SQL-запросы в логах, удобно для отладки
engine = create_engine(
    DATABASE_URL, connect_args={"check_same_thread": False}, echo=False
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()
