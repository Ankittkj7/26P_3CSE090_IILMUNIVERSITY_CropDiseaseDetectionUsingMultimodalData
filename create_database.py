from backend.app.db.database import Base, engine
from backend.app.db.models import User

Base.metadata.create_all(bind=engine)

print("AgroFusionAI database initialized successfully.")
