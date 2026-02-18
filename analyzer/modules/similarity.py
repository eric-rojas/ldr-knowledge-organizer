# modules/similarity.py
"""
Cálculo de similitudes entre notas
"""

import logging
from typing import Dict, List, Tuple

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from config import MAX_FEATURES, NGRAM_RANGE, WEIGHTS

logger = logging.getLogger(__name__)


class TextNormalizer:
    """Normaliza texto para mejorar comparaciones"""

    def __init__(self):
        # Mapeo de caracteres con acento a sin acento
        self.accent_map = str.maketrans(
            "áéíóúÁÉÍÓÚàèìòùÀÈÌÒÙäëïöüÄËÏÖÜâêîôûÂÊÎÔÛñÑ",
            "aeiouAEIOUaeiouAEIOUaeiouAEIOUaeiouAEIOUnN",
        )

    def normalize(self, text: str) -> str:
        """
        Normaliza texto para comparación

        Aplica:
        - Lowercase
        - Sin acentos
        - Guiones/underscores a espacios
        - Múltiples espacios a uno solo
        - Sin caracteres especiales (excepto letras y números)
        """
        if not text:
            return ""

        # 1. Lowercase
        text = text.lower()

        # 2. Remover acentos
        text = text.translate(self.accent_map)

        # 3. Guiones y underscores a espacios
        text = text.replace("-", " ").replace("_", " ")

        # 4. Remover caracteres especiales (mantener letras, números, espacios)
        import re

        text = re.sub(r"[^\w\s]", " ", text)

        text = re.sub(r"[^\w\s]", " ", text)

        # 5. Múltiples espacios a uno solo
        text = re.sub(r"\s+", " ", text)

        # 6. Trim
        text = text.strip()

        # 7. Eliminar TODOS los espacios
        text = text.replace(" ", "")

        return text

    def normalize_list(self, items: list) -> list:
        """Normaliza una lista de strings"""
        return [self.normalize(item) for item in items]

    def normalize_dict_values(self, data: dict) -> dict:
        """Normaliza valores de strings en un dict"""
        normalized = {}
        for key, value in data.items():
            if isinstance(value, str):
                normalized[key] = self.normalize(value)
            elif isinstance(value, list):
                normalized[key] = self.normalize_list(value)
            else:
                normalized[key] = value
        return normalized


class SimilarityCalculator:
    """Calcula similitud multi-nivel entre notas"""

    def __init__(self):
        self.normalizer = TextNormalizer()
        self.vectorizer = TfidfVectorizer(
            max_features=MAX_FEATURES,
            ngram_range=NGRAM_RANGE,
            min_df=1,
            max_df=0.8,
            stop_words="english",  # Básico, se mejora con NLTK
        )
        self.tfidf_matrix = None
        self.notes_index = {}

    def fit(self, notes: List[Dict]):
        """Entrena el vectorizador con todas las notas"""
        logger.info(f"Entrenando vectorizador con {len(notes)} notas...")

        # Crear corpus combinando título + keywords + conceptos
        corpus = []
        for i, note in enumerate(notes):
            # NORMALIZAR título
            text_parts = [self.normalizer.normalize(note["title"])]

            # Si tiene metadatos _ko, usar sus conceptos
            if note.get("has_ko_metadata", False):
                concepts = note.get("concepts", {})

                # NORMALIZAR conceptos marcados (peso 3x)
                user_marked = self.normalizer.normalize_list(
                    concepts.get("user_marked", [])
                )
                text_parts.extend(user_marked * 3)

                # NORMALIZAR keywords (peso 2x)
                keywords = self.normalizer.normalize_list(
                    concepts.get("auto_keywords", [])
                )
                text_parts.extend(keywords * 2)

                # NORMALIZAR headings
                headings = self.normalizer.normalize_list(
                    concepts.get("from_headings", [])
                )
                text_parts.extend(headings)

            # Añadir contenido (limitado para no dominar)
            content_words = note.get("content", "")[:500].split()
            text_parts.extend(content_words[:50])

            corpus.append(" ".join(text_parts))
            self.notes_index[note["path"]] = i

        # Vectorizar
        self.tfidf_matrix = self.vectorizer.fit_transform(corpus)
        logger.info("Vectorización completada")

    def calculate_similarity(self, note_a: Dict, note_b: Dict) -> Dict[str, float]:
        """Calcula similitud multi-nivel entre dos notas"""

        scores = {}

        # Nivel 1: Metadatos estructurales
        scores["metadata"] = self._metadata_similarity(note_a, note_b)

        # Nivel 2: Keywords (solo si tienen metadatos)
        if note_a.get("has_ko_metadata") and note_b.get("has_ko_metadata"):
            scores["keywords"] = self._keyword_similarity(note_a, note_b)
        else:
            scores["keywords"] = 0.0

        # Nivel 3: Similitud semántica (TF-IDF)
        scores["semantic"] = self._semantic_similarity(note_a, note_b)

        # Nivel 4: Conexiones explícitas
        scores["explicit"] = self._explicit_connection(note_a, note_b)

        # Ponderación
        total = sum(scores[k] * WEIGHTS[k] for k in scores)

        return {"total": total, "breakdown": scores}

    def _metadata_similarity(self, note_a: Dict, note_b: Dict) -> float:
        """Similitud basada en metadatos estructurales"""
        score = 0.0

        # Misma carpeta
        if note_a.get("folder") == note_b.get("folder"):
            score += 0.4

        # Misma sección
        if note_a.get("section") == note_b.get("section"):
            score += 0.3

        # Tags compartidos (si ambas tienen metadatos)
        if note_a.get("has_ko_metadata") and note_b.get("has_ko_metadata"):
            # ✨ NORMALIZAR tags
            tags_a = set(
                self.normalizer.normalize_list(
                    note_a.get("relations", {}).get("tags", [])
                )
            )
            tags_b = set(
                self.normalizer.normalize_list(
                    note_b.get("relations", {}).get("tags", [])
                )
            )

            if tags_a and tags_b:
                jaccard = len(tags_a & tags_b) / len(tags_a | tags_b)
                score += jaccard * 0.3

        return min(score, 1.0)

    def _keyword_similarity(self, note_a: Dict, note_b: Dict) -> float:
        """Similitud de keywords usando Jaccard (incluye tags)"""
        # ✨ NORMALIZAR antes de comparar
        concepts_a = set()

        # Conceptos marcados ==así==
        concepts_a.update(
            self.normalizer.normalize_list(
                note_a.get("concepts", {}).get("user_marked", [])
            )
        )

        # Keywords automáticos
        concepts_a.update(
            self.normalizer.normalize_list(
                note_a.get("concepts", {}).get("auto_keywords", [])
            )
        )

        # Tags #así también cuentan como keywords
        concepts_a.update(
            self.normalizer.normalize_list(note_a.get("relations", {}).get("tags", []))
        )

        concepts_b = set()

        # Conceptos marcados ==así==
        concepts_b.update(
            self.normalizer.normalize_list(
                note_b.get("concepts", {}).get("user_marked", [])
            )
        )

        # Keywords automáticos
        concepts_b.update(
            self.normalizer.normalize_list(
                note_b.get("concepts", {}).get("auto_keywords", [])
            )
        )

        # Tags #así también cuentan como keywords
        concepts_b.update(
            self.normalizer.normalize_list(note_b.get("relations", {}).get("tags", []))
        )

        if not concepts_a or not concepts_b:
            return 0.0

        intersection = concepts_a & concepts_b
        union = concepts_a | concepts_b

        return len(intersection) / len(union) if union else 0.0

    def _semantic_similarity(self, note_a: Dict, note_b: Dict) -> float:
        """Similitud semántica usando TF-IDF"""
        if self.tfidf_matrix is None:
            return 0.0

        idx_a = self.notes_index.get(note_a["path"])
        idx_b = self.notes_index.get(note_b["path"])

        if idx_a is None or idx_b is None:
            return 0.0

        vec_a = self.tfidf_matrix[idx_a]
        vec_b = self.tfidf_matrix[idx_b]

        return cosine_similarity(vec_a, vec_b)[0, 0]

    def _explicit_connection(self, note_a: Dict, note_b: Dict) -> float:
        """Verifica si ya existe conexión explícita"""
        if not note_a.get("has_ko_metadata"):
            return 0.0

        links_a = note_a.get("relations", {}).get("explicit_links", [])

        # Si A ya enlaza a B
        if note_b["title"] in links_a:
            return 1.0

        # Si B enlaza a A (si B tiene metadatos)
        if note_b.get("has_ko_metadata"):
            links_b = note_b.get("relations", {}).get("explicit_links", [])
            if note_a["title"] in links_b:
                return 1.0

        return 0.0


class StratifiedSearch:
    """
    Búsqueda de similitudes en TODO el vault

    CAMBIO: Ya no es estratificada. Busca en todas las notas sin importar carpeta.
    Esto permite mejores conexiones en vaults grandes con estructura compleja.
    """

    def __init__(self, all_notes: List[Dict], calculator: SimilarityCalculator):
        self.all_notes = all_notes
        self.calculator = calculator

    def find_similar(
        self, target_note: Dict, threshold: float = 0.3, max_results: int = 10
    ) -> List[Dict]:
        """
        Busca notas similares en TODO el vault

        Args:
            target_note: Nota objetivo
            threshold: Score mínimo de similitud
            max_results: Máximo número de resultados

        Returns:
            Lista de similitudes ordenadas por score
        """
        # ✅ REGLA: Solo buscar similares para notas formateadas
        if not target_note.get("has_ko_metadata", False):
            logger.debug(f"Nota {target_note['title']} no tiene _ko, saltando")
            return []

        logger.debug(f"Buscando similitudes para: {target_note['title']}")

        similarities = []

        # Buscar en TODAS las notas del vault
        for candidate in self.all_notes:
            # Saltar la misma nota
            if candidate["path"] == target_note["path"]:
                continue

            # Calcular similitud
            sim = self.calculator.calculate_similarity(target_note, candidate)
            # DEBUG: Mostrar breakdown de similitud
            if sim["total"] > 0.1:  # Mostrar cualquier cosa > 0.1
                logger.info(
                    f"  {candidate['title']}: total={sim['total']:.3f} | meta={sim['breakdown']['metadata']:.3f} | kw={sim['breakdown']['keywords']:.3f} | sem={sim['breakdown']['semantic']:.3f}"
                )

            if sim["total"] >= threshold:
                similarities.append(
                    {
                        "note": candidate,
                        "score": sim["total"],
                        "breakdown": sim["breakdown"],
                        "reason": self._generate_reason(sim),
                    }
                )

        # Ordenar por score descendente
        similarities.sort(key=lambda x: x["score"], reverse=True)

        # Limitar resultados
        results = similarities[:max_results]

        logger.debug(
            f"Encontradas {len(similarities)} similitudes totales, retornando top {len(results)}"
        )

        return results

    def _generate_reason(self, similarity: Dict) -> str:
        """Genera explicación legible de la similitud"""
        breakdown = similarity["breakdown"]
        reasons = []

        if breakdown["explicit"] > 0:
            reasons.append("Ya existe conexión")

        if breakdown["metadata"] > 0.5:
            reasons.append("Mismo contexto")

        if breakdown["keywords"] > 0.4:
            reasons.append("Conceptos compartidos")

        if breakdown["semantic"] > 0.6:
            reasons.append("Contenido similar")

        if not reasons:
            reasons.append("Similitud general")

        return "; ".join(reasons)
