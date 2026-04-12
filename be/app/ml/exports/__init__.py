from app.ml.exports.base import ExportStrategy
from app.ml.exports.graph import CypherExport, GraphMLExport, GraphSONExport
from app.ml.exports.structured import CSVExport, JSONExport, ParquetExport
from app.ml.exports.template import TemplateExport
from app.ml.exports.training import BIOExport, JSONLExport, SpaCyExport


def get_export_strategy(format_name: str) -> ExportStrategy:
    """Return the export strategy for the given format name."""
    strategies: dict[str, type[ExportStrategy]] = {
        "json": JSONExport,
        "csv": CSVExport,
        "parquet": ParquetExport,
        "bio": BIOExport,
        "jsonl": JSONLExport,
        "spacy": SpaCyExport,
        "graphml": GraphMLExport,
        "graphson": GraphSONExport,
        "cypher": CypherExport,
        "custom": TemplateExport,
    }
    strategy_cls = strategies.get(format_name)
    if not strategy_cls:
        valid = ", ".join(strategies.keys())
        raise ValueError(f"Unknown export format: {format_name!r}. Valid options: {valid}")
    return strategy_cls()
