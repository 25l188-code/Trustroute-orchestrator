import os
import logging
import time
import chromadb
from chromadb.api.types import EmbeddingFunction, Documents, Embeddings
from backend.config.settings import Config

logger = logging.getLogger(__name__)

class SimpleHashingEmbeddingFunction(EmbeddingFunction):
    """
    A lightweight, deterministic word-hashing embedding function.
    Requires no internet connection, no downloads, and runs instantly on RPi 5 CPU.
    Produces 128-dimensional normalized document vectors.
    """
    def __call__(self, input: Documents) -> Embeddings:
        embeddings = []
        for doc in input:
            vector = [0.0] * 128
            # Simple text tokenization
            tokens = doc.lower().replace(",", " ").replace(".", " ").split()
            if not tokens:
                embeddings.append(vector)
                continue
                
            for t in tokens:
                # Deterministic hash to map token to index 0-127
                idx = abs(hash(t)) % 128
                vector[idx] += 1.0
                
            # L2 normalization
            magnitude = sum(x * x for x in vector) ** 0.5
            if magnitude > 0:
                vector = [x / magnitude for x in vector]
            embeddings.append(vector)
        return embeddings

class DbService:
    def __init__(self):
        # Ensure database directory exists
        os.makedirs(Config.CHROMA_DB_DIR, exist_ok=True)
        self.embedding_fn = SimpleHashingEmbeddingFunction()
        try:
            self.client = chromadb.PersistentClient(path=Config.CHROMA_DB_DIR)
            self.collection = self.client.get_or_create_collection(
                name="trustroute_history",
                embedding_function=self.embedding_fn
            )
            logger.info("ChromaDB initialized successfully.")
        except Exception as e:
            logger.error(f"Failed to initialize ChromaDB: {e}. Falling back to in-memory dictionary.")
            self.client = None
            self.collection = None
            self._fallback_db = {}

    def store_execution(self, task_id: str, task_type: str, prompt: str, routing_decision: str, verification_score: int, execution_time: float, cost: float, payload_reduction: float, status: str):
        """Stores a task execution history log."""
        if self.collection:
            try:
                self.collection.add(
                    ids=[task_id],
                    documents=[prompt],
                    metadatas=[{
                        "task_type": task_type,
                        "routing_decision": routing_decision,
                        "verification_score": int(verification_score),
                        "execution_time": float(execution_time),
                        "cost": float(cost),
                        "payload_reduction": float(payload_reduction),
                        "status": status,
                        "timestamp": time.time() if 'time' in globals() else 1719705600
                    }]
                )
            except Exception as e:
                logger.error(f"Failed to write to ChromaDB: {e}")
        else:
            self._fallback_db[task_id] = {
                "prompt": prompt,
                "task_type": task_type,
                "routing_decision": routing_decision,
                "verification_score": verification_score,
                "execution_time": execution_time,
                "cost": cost,
                "payload_reduction": payload_reduction,
                "status": status
            }

    def query_similar(self, prompt: str, n_results: int = 3) -> list[dict]:
        """Queries for similar historical prompts to retrieve their metadata."""
        if self.collection:
            try:
                results = self.collection.query(
                    query_texts=[prompt],
                    n_results=n_results
                )
                
                # Format results
                formatted = []
                if results and results.get("ids") and results["ids"][0]:
                    ids = results["ids"][0]
                    docs = results["documents"][0]
                    metadatas = results["metadatas"][0]
                    
                    for i in range(len(ids)):
                        item = metadatas[i].copy()
                        item["id"] = ids[i]
                        item["prompt"] = docs[i]
                        formatted.append(item)
                return formatted
            except Exception as e:
                logger.error(f"ChromaDB query failed: {e}")
                return []
        else:
            # Simple fallback text search
            matches = []
            for tid, item in self._fallback_db.items():
                if any(word in item["prompt"].lower() for word in prompt.lower().split()):
                    matches.append({"id": tid, **item})
                if len(matches) >= n_results:
                    break
            return matches

    def get_all_history(self, limit: int = 50) -> list[dict]:
        """Returns the execution history list."""
        if self.collection:
            try:
                # Querying with a dummy or empty filter to get everything
                results = self.collection.get(limit=limit)
                formatted = []
                if results and results.get("ids"):
                    ids = results["ids"]
                    docs = results.get("documents", [""] * len(ids))
                    metadatas = results.get("metadatas", [{}] * len(ids))
                    for i in range(len(ids)):
                        item = metadatas[i].copy() if metadatas[i] else {}
                        item["id"] = ids[i]
                        item["prompt"] = docs[i] if i < len(docs) else ""
                        formatted.append(item)
                # Sort by timestamp desc if available
                formatted.sort(key=lambda x: x.get("timestamp", 0), reverse=True)
                return formatted
            except Exception as e:
                logger.error(f"ChromaDB fetch history failed: {e}")
                return []
        else:
            return [{"id": k, **v} for k, v in self._fallback_db.items()]
