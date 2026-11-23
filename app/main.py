from fastapi import FastAPI

from app.dependencies.db import lifespan
from app.routers import pagamentos

app = FastAPI(title="Sistema de Hotel", lifespan=lifespan)

app.include_router(pagamentos.router)
