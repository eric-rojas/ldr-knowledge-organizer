# modules/vault_scanner.py
"""
Escanea el vault de Obsidian y carga notas
"""

import hashlib
import logging
import os
from pathlib import Path
from typing import Dict, List, Optional

import frontmatter

logger = logging.getLogger(__name__)


class VaultScanner:
    """Escanea y carga notas del vault de Obsidian"""

    def __init__(self, vault_path: str):
        self.vault_path = Path(vault_path)
        if not self.vault_path.exists():
            raise ValueError(f"Vault path no existe: {vault_path}")

    def scan(self, cache=None, force_rescan: bool = False) -> List[Dict]:
        """
        Escanea el vault y retorna lista de notas

        Args:
            cache: CacheManager opcional para optimización
            force_rescan: Forzar re-escaneo completo

        Returns:
            Lista de diccionarios con datos de notas
        """
        logger.info(f"Escaneando vault: {self.vault_path}")

        notes = []
        markdown_files = list(self.vault_path.rglob("*.md"))

        logger.info(f"Encontrados {len(markdown_files)} archivos .md")

        for file_path in markdown_files:
            # Ignorar carpeta .obsidian
            if ".obsidian" in file_path.parts:
                continue

            try:
                note_data = self._load_note(file_path, cache, force_rescan)
                if note_data:
                    notes.append(note_data)
            except Exception as e:
                logger.error(f"Error cargando {file_path}: {e}")
                continue

        logger.info(f"Cargadas {len(notes)} notas exitosamente")
        return notes

    def load_single_note(
        self, relative_path: str, cache=None, force_rescan: bool = False
    ) -> Dict:
        """
        Carga una nota específica por su path relativo

        Args:
            relative_path: Path relativo desde el vault (ej: "Universidad/Calculo.md")
            cache: CacheManager opcional
            force_rescan: Forzar recarga

        Returns:
            Diccionario con datos de la nota

        Raises:
            FileNotFoundError: Si la nota no existe
            ValueError: Si la nota no tiene _ko (no está formateada) o hay error al cargar
        """
        # Construir path absoluto
        file_path = self.vault_path / relative_path

        # Verificar que existe
        if not file_path.exists():
            raise FileNotFoundError(f"Nota no encontrada: {relative_path}")

        # Verificar que es .md
        if file_path.suffix != ".md":
            raise ValueError(f"El archivo no es markdown: {relative_path}")

        # Ignorar si está en .obsidian
        if ".obsidian" in file_path.parts:
            raise ValueError(f"No se pueden cargar archivos de .obsidian")

        # Cargar nota
        logger.info(f"Cargando nota específica: {relative_path}")
        note_data = self._load_note(file_path, cache, force_rescan)

        # Verificar que se cargó correctamente
        if not note_data:
            raise ValueError(f"Error al parsear la nota: {relative_path}")

        # ✅ VALIDAR que tiene _ko
        if not note_data.get("has_ko_metadata", False):
            raise ValueError(
                f"La nota '{relative_path}' no está formateada. "
                f"Ejecuta primero el comando 'Analizar nota actual' en el plugin de Obsidian."
            )

        logger.info(f"✓ Nota cargada y validada: {note_data['title']}")
        return note_data

    def _load_note(
        self, file_path: Path, cache=None, force_rescan: bool = False
    ) -> Optional[Dict]:
        """Carga una nota individual"""

        # Leer archivo
        try:
            with open(file_path, "r", encoding="utf-8") as f:
                content = f.read()
        except Exception as e:
            logger.error(f"Error leyendo {file_path}: {e}")
            return None

        # Parsear frontmatter
        try:
            post = frontmatter.loads(content)
            fm = post.metadata
            body = post.content
        except Exception as e:
            logger.warning(f"No se pudo parsear frontmatter en {file_path}: {e}")
            # Nota sin frontmatter válido - aún puede usarse para similitudes
            fm = {}
            body = content

        # Calcular hash del contenido
        content_hash = hashlib.md5(content.encode()).hexdigest()

        # Verificar cache si está disponible
        if cache and not force_rescan:
            cached = cache.get_note(str(file_path))
            if cached and cached.get("content_hash") == content_hash:
                logger.debug(f"Usando cache para {file_path.name}")
                return cached

        # Extraer información del path
        rel_path = file_path.relative_to(self.vault_path)
        folder = rel_path.parent.name if rel_path.parent != Path(".") else "root"
        section = rel_path.parts[0] if len(rel_path.parts) > 1 else "root"

        # Construir objeto de nota
        note_data = {
            "path": str(rel_path),
            "absolute_path": str(file_path),
            "title": file_path.stem,
            "folder": folder,
            "section": section,
            "content": body,
            "content_hash": content_hash,
            "frontmatter": fm,
            "has_ko_metadata": "_ko" in fm,  # ✅ Identificar notas formateadas
        }

        # Si tiene metadatos _ko, extraerlos
        if note_data["has_ko_metadata"]:
            ko_meta = fm.get("_ko", {})
            note_data["ko_metadata"] = ko_meta

            # Extraer campos útiles
            note_data["structure"] = ko_meta.get("structure", {})
            note_data["concepts"] = ko_meta.get("concepts", {})
            note_data["relations"] = ko_meta.get("relations", {})
        else:
            # Nota sin formato - datos mínimos
            note_data["ko_metadata"] = None
            note_data["structure"] = {}
            note_data["concepts"] = {
                "user_marked": [],
                "auto_keywords": [],
                "from_headings": [],
            }
            note_data["relations"] = {"explicit_links": [], "tags": []}

        return note_data

    def should_update_note(self, note: Dict) -> bool:
        """
        Determina si una nota debe ser actualizada con sugerencias

        REGLA: Solo actualizar notas que tienen _ko (fueron formateadas)
        """
        return note.get("has_ko_metadata", False)

    def can_use_for_similarity(self, note: Dict) -> bool:
        """
        Determina si una nota puede usarse para calcular similitudes

        REGLA: Cualquier nota .md puede usarse
        """
        return True  # Todas las notas contribuyen a similitudes
