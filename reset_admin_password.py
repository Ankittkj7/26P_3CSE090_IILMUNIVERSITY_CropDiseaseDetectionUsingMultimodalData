from getpass import getpass

from backend.app.db.database import SessionLocal
from backend.app.db.models import User
from backend.app.core.security import hash_password


email = input("Admin email: ").strip().lower()
new_password = getpass("New admin password: ")

db = SessionLocal()

try:
    user = db.query(User).filter(User.email == email).first()

    if not user:
        print("Admin account not found.")
    else:
        user.password = hash_password(new_password)
        user.role = "admin"
        db.commit()

        print("Admin password updated successfully.")
        print(f"Admin email: {user.email}")
        print(f"Admin role: {user.role}")

finally:
    db.close()
