import asyncio
from app.db.db import engine
from app.repositories.age import fetch_cypher
from app.repositories.graph import fetch_full_graph

# TODO: Remove this
async def debug_graph():
    print("\n--- Testing fetch_cypher directly ---")
    async with engine.connect() as conn:
        try:
            # First, check raw results with fetch_cypher
            nodes = await fetch_cypher(conn, "MATCH (n) RETURN n")
            print(f"fetch_cypher Nodes count: {len(nodes)}")
            if nodes:
                print(f"First Node Type: {type(nodes[0])}")
                print(f"First Node Value: {nodes[0]}")
            
            edges = await fetch_cypher(conn, "MATCH ()-[r]->() RETURN r")
            print(f"fetch_cypher Edges count: {len(edges)}")
            if edges:
                print(f"First Edge Type: {type(edges[0])}")
                print(f"First Edge Value: {edges[0]}")
                
            print("\n--- Testing fetch_full_graph ---")
            full = await fetch_full_graph(conn)
            print(f"Nodes via fetch_full_graph: {len(full['nodes'])}")
            print(f"Edges via fetch_full_graph: {len(full['edges'])}")
        except Exception as e:
            print(f"Error: {e}")

if __name__ == "__main__":
    asyncio.run(debug_graph())
