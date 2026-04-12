from abc import ABC, abstractmethod
from typing import Any


class ExportStrategy(ABC):
    """Base interface for all export formats."""

    @abstractmethod
    async def export(self, data: dict[str, Any], **kwargs: Any) -> str | bytes:
        """Export the provided data to the target format.

        Returns:
            str for text formats (JSON, CSV, BIO, etc.)
            bytes for binary formats (Parquet, etc.)
        """

    @property
    @abstractmethod
    def format_name(self) -> str:
        """Return the format identifier (e.g., 'json', 'bio', 'graphml')."""

    @property
    def content_type(self) -> str:
        """MIME type for the export."""
        return "text/plain"

    @property
    def file_extension(self) -> str:
        """File extension without the dot."""
        return "txt"
