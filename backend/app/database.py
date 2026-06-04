import os
import datetime
from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Text, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship

# Determine Database URL - Default to SQLite for local fallback if PostgreSQL is not configured
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./aero_fusion.db")

# Set up appropriate connect args (SQLite needs check_same_thread=False)
connect_args = {}
if DATABASE_URL.startswith("sqlite"):
    connect_args["check_same_thread"] = False

# Create engine & session factory
try:
    engine = create_engine(DATABASE_URL, connect_args=connect_args)
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
except Exception as e:
    print(f"Database connection error: {e}. Falling back to in-memory SQLite.")
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

class UploadSession(Base):
    __tablename__ = "upload_sessions"

    id = Column(String(50), primary_key=True, index=True)
    filename = Column(String(255), nullable=False)
    file_size = Column(Integer)
    row_count = Column(Integer, default=0)
    col_count = Column(Integer, default=0)
    status = Column(String(50), default="PENDING")  # PENDING, PROCESSING, COMPLETED, FAILED
    quality_score = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    # JSON-encoded statistics of features
    statistics = Column(Text, nullable=True)
    
    runs = relationship("PipelineRun", back_populates="session")

class PipelineRun(Base):
    __tablename__ = "pipeline_runs"

    id = Column(String(50), primary_key=True, index=True)
    session_id = Column(String(50), ForeignKey("upload_sessions.id"))
    step = Column(String(100), nullable=False)  # INGESTION, PREPROCESSING, FEATURE_ENG, INFERENCE
    status = Column(String(50), default="PENDING")
    logs = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    session = relationship("UploadSession", back_populates="runs")

class PredictionResult(Base):
    __tablename__ = "prediction_results"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    session_id = Column(String(50), ForeignKey("upload_sessions.id"))
    station_name = Column(String(100), nullable=False)
    prediction_time = Column(DateTime, nullable=False)
    horizon_hours = Column(Integer, nullable=False)  # 1, 6, 24, 168 (7 days)
    pm25_forecast = Column(Float, nullable=False)
    aqi_class = Column(String(50), nullable=False)  # Good, Moderate, Poor, Severe
    confidence = Column(Float, default=0.95)
    causal_factors = Column(Text, nullable=True)  # JSON-encoded explainability scores
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

def init_db():
    Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
