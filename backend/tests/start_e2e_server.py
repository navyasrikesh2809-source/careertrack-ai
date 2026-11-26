import os
import subprocess
import sys
import tempfile
from pathlib import Path

from sqlalchemy.engine import URL


database_path = Path(tempfile.gettempdir()) / f"careertrack-e2e-{os.getpid()}.sqlite3"
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ["DATABASE_URL"] = URL.create(
    "sqlite",
    database=str(database_path),
).render_as_string(hide_password=False)

subprocess.run(
    [sys.executable, "-m", "alembic", "upgrade", "head"],
    check=True,
)

import uvicorn

try:
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, log_level="warning")
finally:
    if database_path.exists():
        database_path.unlink()
