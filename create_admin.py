from getpass import getpass

from backend.app.db.database import SessionLocal
from backend.app.db.models import User
from backend.app.core.security import hash_password


def main():
    db = SessionLocal()

    try:
        name = input("Admin name: ").strip()
        email = input("Admin email: ").strip().lower()
        password = getpass("Admin password: ")

        existing_user = (
            db.query(User)
            .filter(User.email == email)
            .first()
        )

        if existing_user:
            existing_user.role = "admin"
            db.commit()
            print("Existing user is now an admin.")
            return

        admin = User(
            name=name,
            email=email,
            password=hash_password(password),
            role="admin"
        )

        db.add(admin)
        db.commit()
        db.refresh(admin)

        print("Admin account created successfully.")
        print(f"Admin ID: {admin.id}")
        print(f"Admin email: {admin.email}")
        print(f"Admin role: {admin.role}")

    finally:
        db.close()


if __name__ == "__main__":
    main()
