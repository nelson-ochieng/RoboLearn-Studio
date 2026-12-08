import argparse
import getpass
from pathlib import Path
import sqlite3

from sqlalchemy import select

from .db import Base, Session, User, engine
from .security import passwords


def main():
    parser = argparse.ArgumentParser(description="Local RoboLearn administration")
    actions = parser.add_subparsers(dest="action", required=True)
    recover = actions.add_parser("password", help="Reset an account password with local OS access")
    recover.add_argument("email")
    admin = actions.add_parser("admin", help="Promote a locally registered account")
    admin.add_argument("email")
    backup = actions.add_parser("backup", help="Create a consistent SQLite backup")
    backup.add_argument("destination", type=Path)
    args = parser.parse_args()
    if args.action == "backup":
        source = engine.url.database
        if engine.dialect.name != "sqlite" or source in {None, ":memory:"} or not Path(source).is_file():
            parser.error("Backup requires an existing SQLite database")
        try:
            args.destination.touch(exist_ok=False)
        except FileExistsError:
            parser.error("Choose a destination that does not exist")
        try:
            with sqlite3.connect(source) as original, sqlite3.connect(args.destination) as copy:
                original.backup(copy)
        except Exception:
            args.destination.unlink()
            raise
        return
    Base.metadata.create_all(engine)
    with Session.begin() as session:
        user = session.scalar(select(User).where(User.email == args.email.lower()))
        if not user:
            parser.error("Register the account first")
        if args.action == "admin":
            user.role = "administrator"
        else:
            password = getpass.getpass("New password (12–128 characters): ")
            if not 12 <= len(password) <= 128 or password != getpass.getpass("Confirm password: "):
                parser.error("Passwords must match and satisfy the length requirement")
            from sqlalchemy import delete
            from .db import Token

            user.password = passwords.hash(password)
            session.execute(delete(Token).where(Token.user_id == user.id))


if __name__ == "__main__":
    main()
