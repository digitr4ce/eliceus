export const CYPHER_HISTORY_STORAGE_KEY = "eliceus.cypherHistory"
export const CYPHER_HISTORY_MAX = 10

export type CypherExample = {
  query: string
  description: string
}

export const CYPHER_EXAMPLES: CypherExample[] = [
  {
    query: "MATCH (n) RETURN n LIMIT 20",
    description: "First 20 nodes of any type",
  },
  {
    query: "MATCH (n:Event) RETURN n LIMIT 20",
    description: "Only Event nodes",
  },
  {
    query: "MATCH (a)-[r]->(b) WHERE type(r) = 'MENTIONS' RETURN r LIMIT 20",
    description: "MENTIONS relationships between nodes",
  },
  {
    query:
      "MATCH (a)-[r]->(b) WHERE NOT type(r) IN ['MENTIONS', 'INVOLVES', 'OCCURS_IN', 'HAS_SPAN', 'EVENT_HAS_SPAN', 'ALIAS_OF', 'BELONGS_TO', 'LOCATED_IN'] RETURN r LIMIT 20",
    description: "Everything except the default/structural relations",
  },
  {
    query: "MATCH (a)-[r]->(b) WHERE NOT type(r) = 'MARRIED_TO' RETURN r LIMIT 20",
    description: "Everything except MARRIED_TO",
  },
  {
    query: "MATCH (a)-[r]->(b) WHERE type(r) = 'MARRIED_TO' RETURN r LIMIT 20",
    description: "Only MARRIED_TO",
  },
  {
    query: "MATCH p = (a)-[*1..2]->(b) RETURN p LIMIT 10",
    description: "Paths of 1–2 hops between nodes",
  },
  {
    query: "MATCH (n) RETURN count(n)",
    description: "Total node count in the graph",
  },
  {
    query: "MATCH (n) UNWIND labels(n) AS l RETURN DISTINCT l",
    description: "Distinct node types (Document, Entity, Event, Collection)",
  },
]

export const CYPHER_DOCS_URL = "https://neo4j.com/docs/cypher-manual/current/"
export const AGE_DOCS_URL = "https://age.apache.org/age-manual/master/"
