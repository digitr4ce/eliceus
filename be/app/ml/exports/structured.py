import json
from typing import Any

from app.ml.exports.base import ExportStrategy


class JSONExport(ExportStrategy):
    """Export annotations as JSON."""

    async def export(self, data: dict[str, Any], **kwargs: Any) -> str:
        return json.dumps(data, indent=2, ensure_ascii=False)

    @property
    def format_name(self) -> str:
        return "json"

    @property
    def content_type(self) -> str:
        return "application/json"

    @property
    def file_extension(self) -> str:
        return "json"


class CSVExport(ExportStrategy):
    """Export annotations as CSV."""

    async def export(self, data: dict[str, Any], **kwargs: Any) -> str:
        import csv
        import io

        output = io.StringIO()
        writer = csv.writer(output)

        # Flatten nested structures into rows
        rows: list[dict[str, Any]] = []
        for collection_name, items in data.items():
            if isinstance(items, list):
                for item in items:
                    if isinstance(item, dict):
                        rows.append({"collection": collection_name, **item})

        if not rows:
            return ""

        fieldnames = list(rows[0].keys())
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)

        return output.getvalue()

    @property
    def format_name(self) -> str:
        return "csv"

    @property
    def content_type(self) -> str:
        return "text/csv"

    @property
    def file_extension(self) -> str:
        return "csv"


class ParquetExport(ExportStrategy):
    """Export annotations as Parquet."""

    async def export(self, data: dict[str, Any], **kwargs: Any) -> bytes:
        import io

        import pyarrow as pa
        import pyarrow.parquet as pq

        # Flatten into a single table with a collection column
        records: list[dict[str, Any]] = []
        for collection_name, items in data.items():
            if isinstance(items, list):
                for item in items:
                    if isinstance(item, dict):
                        records.append({"collection": collection_name, **item})

        if not records:
            table = pa.table({"collection": []})
        else:
            # Normalize list fields to JSON strings for Parquet compatibility
            for record in records:
                for key, value in record.items():
                    if isinstance(value, list):
                        record[key] = json.dumps(value, ensure_ascii=False)

            table = pa.table(records)

        buf = io.BytesIO()
        pq.write_table(table, buf)
        return buf.getvalue()

    @property
    def format_name(self) -> str:
        return "parquet"

    @property
    def content_type(self) -> str:
        return "application/vnd.apache.parquet"

    @property
    def file_extension(self) -> str:
        return "parquet"
