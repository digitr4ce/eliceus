import pytest

from app.models import Document
from app.services import knowledge


async def create_document(testing_sessionmaker, body: str = "alice met bob") -> Document:
    async with testing_sessionmaker() as session:
        document = Document(title="test", body=body)
        session.add(document)
        await session.commit()
        await session.refresh(document)
        return document


@pytest.mark.asyncio
async def test_create_span_invalid_offsets_returns_400(client, testing_sessionmaker):
    document = await create_document(testing_sessionmaker)

    response = await client.post(
        "/spans",
        json={
            "document_id": document.id,
            "start_offset": 5,
            "end_offset": 3,
            "text": "invalid",
        },
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Invalid selection offsets."


@pytest.mark.asyncio
async def test_create_entity_missing_document_returns_404(client):
    response = await client.post(
        "/entities",
        json={
            "document_id": 999999,
            "start_offset": 0,
            "end_offset": 4,
            "text": "alice",
            "label": "Alice",
        },
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Document not found."


@pytest.mark.asyncio
async def test_create_event_missing_document_returns_404(client):
    response = await client.post(
        "/events",
        json={
            "document_id": 999999,
            "start_offset": 0,
            "end_offset": 4,
            "text": "meeting",
            "label": "Meeting",
        },
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Document not found."


@pytest.mark.asyncio
async def test_create_event_without_entity_in_selection_returns_400(
    client, testing_sessionmaker, monkeypatch
):
    document = await create_document(testing_sessionmaker)

    async def fake_entity_ids_for_spans(*args, **kwargs):
        del args, kwargs
        return []

    monkeypatch.setattr(
        knowledge.graph,
        "get_entity_ids_for_spans",
        fake_entity_ids_for_spans,
    )

    response = await client.post(
        "/events",
        json={
            "document_id": document.id,
            "start_offset": 0,
            "end_offset": 5,
            "text": "alice",
        },
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Event requires at least one entity within the selection."
