# modules/cache_manager.py
"""
Gestión de caché con SQLite para optimizar análisis
"""

import json
import logging
import sqlite3
from pathlib import Path
from typing import Dict, List, Optional

logger = logging.getLogger(__name__)


class CacheManager:
    """Gestiona caché de análisis en SQLite"""

    def __init__(self, db_path: str):
        self.db_path = db_path
        self.conn = None
        self._init_db()

    def _init_db(self):
        """Inicializa base de datos con schema"""
        self.conn = sqlite3.connect(self.db_path)
        self.conn.row_factory = sqlite3.Row

        cursor = self.conn.cursor()

        # Tabla de notas
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS notes (
                path TEXT PRIMARY KEY,
                title TEXT,
                folder TEXT,
                section TEXT,
                content_hash TEXT,
                has_ko_metadata INTEGER,
                last_analyzed TEXT,
                data JSON
            )
        """)

        # Tabla de conexiones/similitudes
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS connections (
                source_path TEXT,
                target_path TEXT,
                similarity_score REAL,
                created_at TEXT,
                PRIMARY KEY (source_path, target_path)
            )
        """)

        # Índices para búsquedas rápidas
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_folder
            ON notes(folder)
        """)

        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_section
            ON notes(section)
        """)

        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_hash
            ON notes(content_hash)
        """)

        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_similarity
            ON connections(similarity_score)
        """)

        self.conn.commit()
        logger.info(f"Cache DB inicializada: {self.db_path}")

    def get_note(self, path: str) -> Optional[Dict]:
        """Obtiene nota del cache"""
        cursor = self.conn.cursor()
        cursor.execute("SELECT * FROM notes WHERE path = ?", (path,))
        row = cursor.fetchone()

        if row:
            data = json.loads(row["data"])
            return data
        return None

    def save_note(self, note: Dict):
        """Guarda nota en cache"""
        cursor = self.conn.cursor()

        # Convertir objetos datetime a strings para JSON
        note_copy = self._serialize_note(note)

        cursor.execute(
            """
            INSERT OR REPLACE INTO notes
            (path, title, folder, section, content_hash, has_ko_metadata, data)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
            (
                note_copy["path"],
                note_copy["title"],
                note_copy["folder"],
                note_copy["section"],
                note_copy["content_hash"],
                1 if note_copy.get("has_ko_metadata", False) else 0,
                json.dumps(note_copy),
            ),
        )

        self.conn.commit()

    def _serialize_note(self, note: Dict) -> Dict:
        """
        Convierte objetos datetime a strings para JSON de forma recursiva
        """
        import copy
        from datetime import datetime

        def convert_datetime_recursive(obj):
            """Convierte datetime recursivamente en cualquier estructura"""
            if isinstance(obj, datetime):
                return obj.isoformat()
            elif isinstance(obj, dict):
                return {
                    key: convert_datetime_recursive(value) for key, value in obj.items()
                }
            elif isinstance(obj, list):
                return [convert_datetime_recursive(item) for item in obj]
            else:
                return obj

        # Crear copia profunda y convertir todos los datetime
        note_copy = copy.deepcopy(note)
        note_copy = convert_datetime_recursive(note_copy)

        return note_copy

    def update_analysis_timestamp(self, path: str, timestamp: str):
        """Actualiza timestamp de último análisis"""
        cursor = self.conn.cursor()
        cursor.execute(
            "UPDATE notes SET last_analyzed = ? WHERE path = ?", (timestamp, path)
        )
        self.conn.commit()

    def save_connection(self, source_path: str, target_path: str, score: float):
        """Guarda conexión detectada"""
        from datetime import datetime

        cursor = self.conn.cursor()
        cursor.execute(
            """
            INSERT OR REPLACE INTO connections
            (source_path, target_path, similarity_score, created_at)
            VALUES (?, ?, ?, ?)
        """,
            (source_path, target_path, score, datetime.now().isoformat()),
        )
        self.conn.commit()

    def get_connections(self, source_path: str) -> List[Dict]:
        """Obtiene conexiones de una nota"""
        cursor = self.conn.cursor()
        cursor.execute(
            """
            SELECT target_path, similarity_score, created_at
            FROM connections
            WHERE source_path = ?
            ORDER BY similarity_score DESC
        """,
            (source_path,),
        )

        rows = cursor.fetchall()
        return [dict(row) for row in rows]

    def get_notes_to_analyze(self) -> List[str]:
        """Obtiene paths de notas que necesitan análisis"""
        cursor = self.conn.cursor()
        cursor.execute("""
            SELECT path FROM notes
            WHERE has_ko_metadata = 1
            AND (last_analyzed IS NULL OR last_analyzed < datetime('now', '-1 day'))
        """)

        rows = cursor.fetchall()
        return [row["path"] for row in rows]

    def clear_connections(self, source_path: str):
        """Limpia conexiones de una nota"""
        cursor = self.conn.cursor()
        cursor.execute("DELETE FROM connections WHERE source_path = ?", (source_path,))
        self.conn.commit()

    def get_stats(self) -> Dict:
        """Obtiene estadísticas del cache"""
        cursor = self.conn.cursor()

        cursor.execute("SELECT COUNT(*) as total FROM notes")
        total = cursor.fetchone()["total"]

        cursor.execute(
            "SELECT COUNT(*) as formatted FROM notes WHERE has_ko_metadata = 1"
        )
        formatted = cursor.fetchone()["formatted"]

        cursor.execute("SELECT COUNT(*) as connections FROM connections")
        connections = cursor.fetchone()["connections"]

        return {
            "total_notes": total,
            "formatted_notes": formatted,
            "total_connections": connections,
        }

    def close(self):
        """Cierra conexión"""
        if self.conn:
            self.conn.close()
            logger.info("Cache DB cerrada")
