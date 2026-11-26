from io import BytesIO
from pathlib import PurePath

from fastapi import status
from pypdf import PdfReader
from pypdf.errors import PdfReadError


MAX_RESUME_SIZE = 5 * 1024 * 1024


class InvalidResumePDF(ValueError):
    def __init__(self, message: str, status_code: int = status.HTTP_422_UNPROCESSABLE_CONTENT):
        super().__init__(message)
        self.status_code = status_code


def extract_resume_text(file_name: str | None, content: bytes) -> str:
    if not file_name:
        raise InvalidResumePDF("A PDF file name is required.")
    name = PurePath(file_name.replace("\\", "/")).name.strip()
    if not name or len(name) > 255:
        raise InvalidResumePDF("The PDF file name is invalid.")
    if not name.lower().endswith(".pdf"):
        raise InvalidResumePDF("Only PDF files are accepted.", status.HTTP_415_UNSUPPORTED_MEDIA_TYPE)
    if not content:
        raise InvalidResumePDF("The uploaded PDF is empty.")
    if len(content) > MAX_RESUME_SIZE:
        raise InvalidResumePDF(
            "PDF files must be 5 MB or smaller.",
            status.HTTP_413_CONTENT_TOO_LARGE,
        )
    if not content.startswith(b"%PDF-"):
        raise InvalidResumePDF(
            "The uploaded file is not a PDF.",
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
        )
    try:
        reader = PdfReader(BytesIO(content))
        if reader.is_encrypted:
            raise InvalidResumePDF("Encrypted PDFs are not supported.")
        return "\n".join(page.extract_text() or "" for page in reader.pages).strip()
    except PdfReadError as exc:
        raise InvalidResumePDF("The uploaded file is not a readable PDF.") from exc
