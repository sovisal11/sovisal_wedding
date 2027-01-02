import sys
from pathlib import Path

# Add backend/ to sys.path so `app.*` imports resolve on Vercel Python runtime
BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402, F401
