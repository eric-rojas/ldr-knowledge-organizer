#!/usr/bin/env python3
# analyzer.py
"""
Knowledge Organizer - Analizador de Similitudes

Script CLI para analizar vault de Obsidian y generar sugerencias de conexiones.

REGLAS:
- Solo actualiza notas que tienen el campo _ko (fueron formateadas con el plugin)
- Usa TODAS las notas para calcular similitudes (formateadas o no)
- No modifica notas sin el campo _ko

Uso:
    # Analizar todas las notas formateadas
    python analyzer.py --vault /ruta/a/vault

    # Analizar solo una nota específica
    python analyzer.py --vault /ruta/a/vault --single-note "Universidad/Calculo.md"

    # Con opciones adicionales
    python analyzer.py --vault /ruta/a/vault --single-note "nota.md" --min-score 0.4
"""

import argparse
import logging
import sys
from datetime import datetime
from pathlib import Path

# Configuración
import config
from modules import (
    CacheManager,
    FrontmatterUpdater,
    SimilarityCalculator,
    StratifiedSearch,
    VaultScanner,
)


def setup_logging(verbose: bool = False):
    """Configura logging"""
    level = logging.DEBUG if verbose else logging.INFO
    logging.basicConfig(
        level=level,
        format=config.LOG_FORMAT,
        handlers=[
            logging.StreamHandler(sys.stdout),
            logging.FileHandler("analyzer.log"),
        ],
    )


def main():
    parser = argparse.ArgumentParser(
        description="Analizador de similitudes para Knowledge Organizer",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Ejemplos:
  # Análisis básico (todas las notas formateadas)
  python analyzer.py --vault /path/to/vault

  # Analizar una sola nota
  python analyzer.py --vault /path/to/vault --single-note "Universidad/Calculo.md"

  # Forzar re-análisis completo
  python analyzer.py --vault /path/to/vault --force

  # Cambiar threshold de similitud
  python analyzer.py --vault /path/to/vault --min-score 0.7

  # Modo verbose
  python analyzer.py --vault /path/to/vault --verbose
        """,
    )

    parser.add_argument(
        "--vault", type=str, required=True, help="Ruta al vault de Obsidian"
    )

    parser.add_argument(
        "--single-note",
        type=str,
        default=None,
        help='Path relativo de una nota específica para analizar (ej: "Universidad/Calculo.md")',
    )

    parser.add_argument(
        "--force",
        action="store_true",
        help="Forzar re-análisis completo (ignorar cache)",
    )

    parser.add_argument(
        "--min-score",
        type=float,
        default=config.MIN_SIMILARITY_SCORE,
        help=f"Score mínimo de similitud (default: {config.MIN_SIMILARITY_SCORE})",
    )

    parser.add_argument(
        "--max-suggestions",
        type=int,
        default=config.MAX_SUGGESTIONS_PER_NOTE,
        help=f"Máximo de sugerencias por nota (default: {config.MAX_SUGGESTIONS_PER_NOTE})",
    )

    parser.add_argument("--verbose", action="store_true", help="Logging detallado")

    parser.add_argument(
        "--stats-only",
        action="store_true",
        help="Solo mostrar estadísticas sin analizar",
    )

    args = parser.parse_args()

    # Setup
    setup_logging(args.verbose)
    logger = logging.getLogger(__name__)

    logger.info("=" * 60)
    logger.info("Knowledge Organizer - Analizador de Similitudes")
    logger.info("=" * 60)

    # Validar vault
    vault_path = Path(args.vault)
    if not vault_path.exists():
        logger.error(f"❌ Vault no encontrado: {vault_path}")
        sys.exit(1)

    logger.info(f"📁 Vault: {vault_path}")
    logger.info(f"⚙️  Min score: {args.min_score}")
    logger.info(f"📊 Max sugerencias: {args.max_suggestions}")

    # Modo single-note
    if args.single_note:
        logger.info(f"🎯 Modo: Analizar nota única")
        logger.info(f"📝 Nota objetivo: {args.single_note}")
    else:
        logger.info(f"🎯 Modo: Analizar todas las notas formateadas")

    # Inicializar componentes
    cache_path = vault_path / ".obsidian" / config.CACHE_DB_NAME
    cache = CacheManager(str(cache_path))
    scanner = VaultScanner(str(vault_path))

    # === MODO SINGLE-NOTE ===
    if args.single_note:
        try:
            # Cargar la nota objetivo (valida que tenga _ko)
            logger.info(f"\n📖 Cargando nota objetivo...")
            target_note = scanner.load_single_note(
                args.single_note, cache=cache, force_rescan=args.force
            )

            # Verificar que se cargó correctamente
            if target_note is None:
                logger.error(f"❌ No se pudo cargar la nota: {args.single_note}")
                cache.close()
                sys.exit(1)

            # Escanear TODAS las notas del vault (para similitudes)
            logger.info(f"\n📖 Escaneando vault completo para similitudes...")
            all_notes = scanner.scan(cache=cache, force_rescan=args.force)

            if not all_notes:
                logger.error("❌ No se encontraron notas en el vault")
                cache.close()
                sys.exit(1)

            # Estadísticas
            formatted_notes = [n for n in all_notes if n.get("has_ko_metadata", False)]
            unformatted_notes = [
                n for n in all_notes if not n.get("has_ko_metadata", False)
            ]

            logger.info(f"\n📊 Estadísticas del vault:")
            logger.info(f"  Total de notas: {len(all_notes)}")
            logger.info(f"  Con formato (_ko): {len(formatted_notes)}")
            logger.info(f"  Sin formato: {len(unformatted_notes)}")

            # Guardar en cache
            logger.info("\n💾 Actualizando cache...")
            for note in all_notes:
                cache.save_note(note)

            # Entrenar modelo con TODAS las notas
            logger.info("\n🧠 Entrenando modelo de similitud...")
            calculator = SimilarityCalculator()
            calculator.fit(all_notes)

            # Búsqueda estratificada
            searcher = StratifiedSearch(all_notes, calculator)

            # Analizar SOLO la nota objetivo
            logger.info(f"\n🔍 Analizando: {target_note['title']}")
            similar = searcher.find_similar(
                target_note, threshold=args.min_score, max_results=args.max_suggestions
            )

            if similar:
                logger.info(f"  ✓ Encontradas {len(similar)} similitudes")

                # Guardar en cache
                for sim in similar:
                    cache.save_connection(
                        target_note["path"], sim["note"]["path"], sim["score"]
                    )

                # Actualizar frontmatter
                logger.info("\n✏️  Actualizando frontmatter...")
                updater = FrontmatterUpdater()
                success = updater.update_note_with_suggestions(
                    target_note["absolute_path"], similar
                )

                if success:
                    logger.info("✅ Nota actualizada exitosamente")
                else:
                    logger.error("❌ Error al actualizar la nota")

            else:
                logger.info(
                    f"  ℹ️  No se encontraron similitudes con score >= {args.min_score}"
                )
                logger.info("  💡 Prueba con un threshold menor usando --min-score 0.2")

        except FileNotFoundError as e:
            logger.error(f"❌ {e}")
            cache.close()
            sys.exit(1)
        except ValueError as e:
            logger.error(f"❌ {e}")
            cache.close()
            sys.exit(1)
        except Exception as e:
            logger.error(f"❌ Error procesando nota: {e}", exc_info=True)
            cache.close()
            sys.exit(1)

        # Cerrar cache
        cache.close()

        logger.info("\n" + "=" * 60)
        logger.info("🎉 Análisis completado!")
        logger.info("=" * 60)
        logger.info("\n💡 Abre la nota en Obsidian para ver las sugerencias")
        return

    # === MODO NORMAL (TODAS LAS NOTAS) ===

    # Escanear vault
    logger.info("\n📖 Escaneando vault...")
    notes = scanner.scan(cache=cache, force_rescan=args.force)

    if not notes:
        logger.warning("⚠️  No se encontraron notas")
        cache.close()
        sys.exit(0)

    # Estadísticas
    formatted_notes = [n for n in notes if n.get("has_ko_metadata", False)]
    unformatted_notes = [n for n in notes if not n.get("has_ko_metadata", False)]

    logger.info(f"\n📊 Estadísticas:")
    logger.info(f"  Total de notas: {len(notes)}")
    logger.info(f"  Con formato (_ko): {len(formatted_notes)}")
    logger.info(f"  Sin formato: {len(unformatted_notes)}")

    if args.stats_only:
        cache_stats = cache.get_stats()
        logger.info(f"\n💾 Cache:")
        logger.info(f"  Notas en cache: {cache_stats['total_notes']}")
        logger.info(f"  Conexiones guardadas: {cache_stats['total_connections']}")
        cache.close()
        return

    if not formatted_notes:
        logger.warning("\n⚠️  No hay notas formateadas para analizar")
        logger.info("💡 Usa el plugin de Obsidian para formatear notas primero")
        cache.close()
        sys.exit(0)

    # Guardar notas en cache
    logger.info("\n💾 Actualizando cache...")
    for note in notes:
        cache.save_note(note)

    # Entrenar modelo de similitud
    logger.info("\n🧠 Entrenando modelo de similitud...")
    calculator = SimilarityCalculator()
    calculator.fit(notes)

    # Búsqueda estratificada
    searcher = StratifiedSearch(notes, calculator)

    # Analizar cada nota formateada
    logger.info(f"\n🔍 Analizando {len(formatted_notes)} notas formateadas...")

    updater = FrontmatterUpdater()
    updates = {}

    for i, note in enumerate(formatted_notes, 1):
        logger.info(f"  [{i}/{len(formatted_notes)}] {note['title']}")

        # Buscar similares
        similar = searcher.find_similar(
            note, threshold=args.min_score, max_results=args.max_suggestions
        )

        if similar:
            logger.info(f"    ✓ Encontradas {len(similar)} similitudes")
            updates[note["absolute_path"]] = similar

            # Guardar en cache
            for sim in similar:
                cache.save_connection(note["path"], sim["note"]["path"], sim["score"])
        else:
            logger.debug(f"    - Sin similitudes suficientes")
            updates[note["absolute_path"]] = []

    # Actualizar frontmatter
    logger.info("\n✏️  Actualizando frontmatter...")
    stats = updater.batch_update(updates)

    logger.info(f"\n✅ Proceso completado:")
    logger.info(f"  Total procesadas: {stats['total']}")
    logger.info(f"  Actualizadas exitosamente: {stats['success']}")
    logger.info(f"  Sin cambios: {stats['skipped']}")
    logger.info(f"  Errores: {stats['failed']}")

    # Cerrar cache
    cache.close()

    logger.info("\n" + "=" * 60)
    logger.info("🎉 Análisis completado!")
    logger.info("=" * 60)
    logger.info("\n💡 Abre tus notas en Obsidian para ver las sugerencias")
    logger.info("   Las encontrarás en: _ko → relations → suggested_links")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n⚠️  Análisis interrumpido por el usuario")
        sys.exit(0)
    except Exception as e:
        logging.error(f"❌ Error fatal: {e}", exc_info=True)
        sys.exit(1)
