"""Graph format exports.

Supports GraphML, GraphSON, and Cypher export formats.
"""

import json
from typing import Any

from app.ml.exports.base import ExportStrategy


class GraphMLExport(ExportStrategy):
    """Export as GraphML (XML)."""

    async def export(self, data: dict[str, Any], **kwargs: Any) -> str:
        import xml.etree.ElementTree as ET

        graphml = ET.Element(
            "graphml",
            xmlns="http://graphml.graphdrawing.org/xmlns",
        )
        graph = ET.SubElement(graphml, "graph", id="knowledge", edgedefault="directed")

        # Key definitions for node properties
        for key_name in ("label", "type", "start_offset", "end_offset"):
            ET.SubElement(
                graphml,
                "key",
                id=key_name,
                for_="node",
                attr_name=key_name,
                attr_type="string",
            )

        node_id = 0
        node_label_to_id: dict[str, str] = {}

        # Add entities as nodes
        for entity in data.get("entities", []):
            node_id_str = f"n{node_id}"
            node_label_to_id[entity["label"]] = node_id_str
            node = ET.SubElement(graph, "node", id=node_id_str)
            ET.SubElement(node, "data", key="label").text = entity["label"]
            ET.SubElement(node, "data", key="type").text = entity["type"]
            ET.SubElement(node, "data", key="start_offset").text = str(entity.get("start_offset", ""))
            ET.SubElement(node, "data", key="end_offset").text = str(entity.get("end_offset", ""))
            node_id += 1

        # Add events as nodes
        for event in data.get("events", []):
            node_id_str = f"n{node_id}"
            node_label_to_id[event["label"]] = node_id_str
            node = ET.SubElement(graph, "node", id=node_id_str)
            ET.SubElement(node, "data", key="label").text = event["label"]
            ET.SubElement(node, "data", key="type").text = event["type"]
            ET.SubElement(node, "data", key="start_offset").text = str(event.get("start_offset", ""))
            ET.SubElement(node, "data", key="end_offset").text = str(event.get("end_offset", ""))
            node_id += 1

        # Add relations as edges
        for relation in data.get("relations", []):
            source_id = node_label_to_id.get(relation["source"], "")
            target_id = node_label_to_id.get(relation["target"], "")
            if source_id and target_id:
                edge = ET.SubElement(
                    graph,
                    "edge",
                    source=source_id,
                    target=target_id,
                )
                ET.SubElement(edge, "data", key="label").text = relation["relation"]

        ET.indent(graphml)
        return ET.tostring(graphml, encoding="unicode", xml_declaration=False)

    @property
    def format_name(self) -> str:
        return "graphml"

    @property
    def content_type(self) -> str:
        return "application/graphml+xml"

    @property
    def file_extension(self) -> str:
        return "graphml"


class GraphSONExport(ExportStrategy):
    """Export as GraphSON 3.0 (JSON)."""

    async def export(self, data: dict[str, Any], **kwargs: Any) -> str:
        vertices: dict[str, dict] = {}
        edges: list[dict] = []

        vertex_id = 0
        label_to_vertex_id: dict[str, str] = {}

        for entity in data.get("entities", []):
            vid = f"v{vertex_id}"
            label_to_vertex_id[entity["label"]] = vid
            vertices[vid] = {
                "id": vid,
                "label": "entity",
                "properties": {
                    "text": entity["label"],
                    "type": entity["type"],
                    "start_offset": entity.get("start_offset", 0),
                    "end_offset": entity.get("end_offset", 0),
                },
            }
            vertex_id += 1

        for event in data.get("events", []):
            vid = f"v{vertex_id}"
            label_to_vertex_id[event["label"]] = vid
            vertices[vid] = {
                "id": vid,
                "label": "event",
                "properties": {
                    "text": event["label"],
                    "type": event["type"],
                    "start_offset": event.get("start_offset", 0),
                    "end_offset": event.get("end_offset", 0),
                },
            }
            vertex_id += 1

        for i, relation in enumerate(data.get("relations", [])):
            source_id = label_to_vertex_id.get(relation["source"], "")
            target_id = label_to_vertex_id.get(relation["target"], "")
            if source_id and target_id:
                edges.append({
                    "id": f"e{i}",
                    "label": relation["relation"],
                    "inV": target_id,
                    "outV": source_id,
                })

        graphson = {
            "vertices": list(vertices.values()),
            "edges": edges,
        }
        return json.dumps(graphson, indent=2, ensure_ascii=False)

    @property
    def format_name(self) -> str:
        return "graphson"

    @property
    def content_type(self) -> str:
        return "application/json"

    @property
    def file_extension(self) -> str:
        return "graphson.json"


class CypherExport(ExportStrategy):
    """Export as Apache AGE / Neo4j Cypher statements."""

    async def export(self, data: dict[str, Any], **kwargs: Any) -> str:
        statements: list[str] = []
        label_to_var: dict[str, str] = {}
        var_counter = 0

        def make_var(label: str) -> str:
            nonlocal var_counter
            # Sanitize label to valid Cypher variable name
            safe = "".join(c if c.isalnum() else "_" for c in label)
            var = f"n_{safe}_{var_counter}"
            var_counter += 1
            return var

        for entity in data.get("entities", []):
            var = make_var(entity["label"])
            label_to_var[entity["label"]] = var
            type_ = entity["type"].replace(" ", "_")
            stmt = (
                f"CREATE ({var}:{type_} "
                f"{{text: '{_escape(entity['label'])}', "
                f"start_offset: {entity.get('start_offset', 0)}, "
                f"end_offset: {entity.get('end_offset', 0)}}});"
            )
            statements.append(stmt)

        for event in data.get("events", []):
            var = make_var(event["label"])
            label_to_var[event["label"]] = var
            type_ = event["type"].replace(" ", "_")
            stmt = (
                f"CREATE ({var}:{type_} "
                f"{{text: '{_escape(event['label'])}', "
                f"start_offset: {event.get('start_offset', 0)}, "
                f"end_offset: {event.get('end_offset', 0)}}});"
            )
            statements.append(stmt)

        for relation in data.get("relations", []):
            source_var = label_to_var.get(relation["source"])
            target_var = label_to_var.get(relation["target"])
            if source_var and target_var:
                rel_type = relation["relation"].replace(" ", "_")
                stmt = (
                    f"MATCH ({source_var}), ({target_var}) "
                    f"CREATE ({source_var})-[:{rel_type}]->({target_var});"
                )
                statements.append(stmt)

        return "\n".join(statements)

    @property
    def format_name(self) -> str:
        return "cypher"

    @property
    def content_type(self) -> str:
        return "text/plain"

    @property
    def file_extension(self) -> str:
        return "cypher"


def _escape(s: str) -> str:
    """Escape single quotes for Cypher."""
    return s.replace("'", "\\'")
