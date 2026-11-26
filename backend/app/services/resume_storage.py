import logging
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from uuid import uuid4
from urllib.request import Request, urlopen

from app.core.config import get_settings


logger = logging.getLogger(__name__)
LOCAL_STORAGE_ROOT = Path(__file__).resolve().parents[2] / "storage" / "resumes"


class ResumeStorageError(Exception):
    pass


def _supabase_credentials() -> tuple[str, str, str] | None:
    settings = get_settings()
    url = settings.supabase_url
    key = (
        settings.supabase_service_role_key.get_secret_value()
        if settings.supabase_service_role_key
        else None
    )
    if bool(url) != bool(key):
        raise ResumeStorageError(
            "Configure both SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, or leave both empty to use private local storage."
        )
    if not url or not key:
        return None
    return url.rstrip("/"), key, settings.supabase_storage_bucket


def _supabase_request(method: str, object_path: str, data: bytes | None = None) -> bytes:
    credentials = _supabase_credentials()
    if credentials is None:
        raise ResumeStorageError("Supabase storage is not configured.")
    base_url, key, bucket = credentials
    encoded_path = quote(object_path, safe="/")
    encoded_bucket = quote(bucket, safe="")
    request = Request(
        f"{base_url}/storage/v1/object/{encoded_bucket}/{encoded_path}",
        data=data,
        method=method,
        headers={
            "Authorization": f"Bearer {key}",
            "apikey": key,
            "Content-Type": "application/pdf",
            "x-upsert": "false",
        },
    )
    try:
        with urlopen(request, timeout=30) as response:
            return response.read()
    except HTTPError as exc:
        logger.warning("Supabase storage request failed with status %s", exc.code)
        raise ResumeStorageError(
            f"Remote resume storage returned HTTP {exc.code}."
        ) from exc
    except URLError as exc:
        logger.warning("Supabase storage request failed: %s", exc.reason)
        raise ResumeStorageError("Remote resume storage is unavailable.") from exc


def _local_path(object_path: str) -> Path:
    root = LOCAL_STORAGE_ROOT.resolve()
    destination = (root / Path(object_path)).resolve()
    if root not in destination.parents:
        raise ResumeStorageError("Invalid private resume storage path.")
    return destination


def save_resume(user_id: int, content: bytes) -> str:
    object_path = f"{user_id}/{uuid4().hex}.pdf"
    if _supabase_credentials() is not None:
        _supabase_request("POST", object_path, content)
        return object_path

    try:
        destination = _local_path(object_path)
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(content)
    except OSError as exc:
        logger.exception("Private local resume storage could not save the uploaded file")
        raise ResumeStorageError("Private local resume storage is unavailable.") from exc
    return object_path


def read_resume(object_path: str) -> bytes:
    if _supabase_credentials() is not None:
        return _supabase_request("GET", object_path)
    try:
        return _local_path(object_path).read_bytes()
    except OSError as exc:
        logger.warning("Private local resume file could not be read")
        raise ResumeStorageError("The private resume file is unavailable.") from exc


def delete_resume_file(object_path: str) -> None:
    if _supabase_credentials() is not None:
        _supabase_request("DELETE", object_path)
        return
    try:
        _local_path(object_path).unlink()
    except FileNotFoundError as exc:
        raise ResumeStorageError("The private resume file is unavailable.") from exc
    except OSError as exc:
        logger.warning("Private local resume file could not be deleted")
        raise ResumeStorageError("The private resume file could not be deleted.") from exc
