from fastapi import FastAPI

from app.dependencies.db import lifespan
from app.routers import pagamentos, quartos, reservas, interno

app = FastAPI(title="Sistema de Hotel", lifespan=lifespan)

app.include_router(pagamentos.router)
app.include_router(quartos.router)
app.include_router(reservas.router)
app.include_router(interno.router)