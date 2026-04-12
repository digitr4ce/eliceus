"""Custom Jinja2 template export.

Allows users to define their own export format via templates.
"""

from typing import Any

from jinja2 import BaseLoader, Environment

from app.ml.exports.base import ExportStrategy

_JINJA_ENV = Environment(loader=BaseLoader(), autoescape=False)

DEFAULT_TEMPLATE = """{% for entity in entities %}
ENTITY: {{ entity.label }} | Type: {{ entity.type }} | {{ entity.start_offset }}-{{ entity.end_offset }}
{% endfor %}
{% for event in events %}
EVENT:  {{ event.label }} | Type: {{ event.type }} | {{ event.start_offset }}-{{ event.end_offset }}
{% endfor %}
{% for relation in relations %}
RELATION: {{ relation.source }} -> {{ relation.target }} [{{ relation.relation }}]
{% endfor %}
"""


class TemplateExport(ExportStrategy):
    """Export using a user-provided Jinja2 template."""

    async def export(self, data: dict[str, Any], **kwargs: Any) -> str:
        template_str = kwargs.get("template", DEFAULT_TEMPLATE)
        template = _JINJA_ENV.from_string(template_str)
        return template.render(
            entities=data.get("entities", []),
            events=data.get("events", []),
            relations=data.get("relations", []),
            spans=data.get("spans", []),
        )

    @property
    def format_name(self) -> str:
        return "custom"

    @property
    def content_type(self) -> str:
        return "text/plain"

    @property
    def file_extension(self) -> str:
        return "txt"
