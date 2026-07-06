from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine, SessionLocal
from app.routers import auth, students, fee_records, templates, reminders, logs, dashboard
from app.scheduler import start_scheduler, stop_scheduler
from app.seed_data import run_seed


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create tables, seed demo data, start background scheduler.
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        run_seed(db)
    finally:
        db.close()
    start_scheduler()
    yield
    # Shutdown
    stop_scheduler()


app = FastAPI(
    title="Fee Reminder Service API",
    description="Reminds students/parents about dues, deadlines, and receipts.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(students.router)
app.include_router(fee_records.router)
app.include_router(templates.router)
app.include_router(reminders.router)
app.include_router(logs.router)
app.include_router(dashboard.router)


@app.get("/api/health", tags=["Health"])
def health_check():
    return {"status": "ok", "service": "fee-reminder-service"}
