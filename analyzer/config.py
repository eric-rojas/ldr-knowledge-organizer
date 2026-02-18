# config.py
"""
Configuración del analizador de conocimiento
"""

# Similitud
MIN_SIMILARITY_SCORE = 0.12  # Score mínimo para considerar similitud
MAX_SUGGESTIONS_PER_NOTE = 10  # Máximo de sugerencias por nota

# TF-IDF
MAX_FEATURES = 500  # Máximo de features para vectorización
NGRAM_RANGE = (1, 2)  # Unigramas y bigramas

# Pesos para cálculo de similitud
WEIGHTS = {
    "metadata": 0.05,  # ↓ Reducido de 0.25 (80% menos peso)
    "keywords": 0.45,  # ↑ Aumentado de 0.30
    "semantic": 0.40,  # ↑ Aumentado de 0.30
    "explicit": 0.10,  # ↓ Reducido de 0.15
}

# Cache
CACHE_DB_NAME = "metadata_cache.db"

# Stopwords adicionales (además de NLTK)
CUSTOM_STOPWORDS = [
    # Español
    "cosa",
    "cosas",
    "ejemplo",
    "ejemplos",
    # Inglés
    "thing",
    "things",
    "example",
    "examples",
]

# Logging
LOG_LEVEL = "INFO"  # DEBUG, INFO, WARNING, ERROR
LOG_FORMAT = "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
