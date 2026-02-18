# Knowledge Organizer - Analizador Python

Analizador de similitudes para el plugin Knowledge Organizer de Obsidian.

## 🎯 ¿Qué hace?

Este script Python:

1. ✅ **Escanea** tu vault de Obsidian
2. ✅ **Identifica** notas formateadas (con campo `_ko`)
3. ✅ **Calcula** similitudes entre TODAS las notas
4. ✅ **Actualiza** solo las notas formateadas con sugerencias
5. ✅ **Respeta** las notas sin formatear (no las modifica)

## 🔑 Reglas Importantes

### Notas CON `_ko` (Formateadas):
- Se analizan para similitudes
- Reciben sugerencias de conexiones
- Se actualiza su campo `_ko.relations.suggested_links`
- Se usa su contenido Y metadatos

### Notas SIN `_ko` (Sin Formatear):
- Su contenido se usa para calcular similitudes
- NO se modifican nunca
- NO reciben sugerencias
- Aparecen en sugerencias de notas formateadas

## 📦 Instalación

### 1. Requisitos

- Python 3.10 o superior
- pip (gestor de paquetes de Python)

### 2. Instalar Dependencias

```bash
cd analyzer
pip install -r requirements.txt
```

O si tienes problemas de permisos:

```bash
pip install -r requirements.txt --user
```

### 3. Verificar Instalación

```bash
python analyzer.py --help
```

Deberías ver la ayuda del comando.

## 🚀 Uso

### Análisis Básico

```bash
python analyzer.py --vault /ruta/a/tu/vault
```

Esto:
- Escanea el vault
- Calcula similitudes
- Actualiza notas formateadas
- Guarda caché para futuros análisis

### Opciones Disponibles

```bash
# Ver estadísticas sin analizar
python analyzer.py --vault /ruta/a/vault --stats-only

# Forzar re-análisis completo (ignorar caché)
python analyzer.py --vault /ruta/a/vault --force

# Cambiar threshold de similitud (0.0 - 1.0)
python analyzer.py --vault /ruta/a/vault --min-score 0.7

# Cambiar máximo de sugerencias por nota
python analyzer.py --vault /ruta/a/vault --max-suggestions 5

# Modo verbose (más detalles)
python analyzer.py --vault /ruta/a/vault --verbose
```

### Combinando Opciones

```bash
# Re-análisis completo con threshold alto
python analyzer.py --vault /path/to/vault --force --min-score 0.7 --verbose
```

## 📊 Ejemplo de Salida

```
============================================================
Knowledge Organizer - Analizador de Similitudes
============================================================
📁 Vault: /Users/tu/Documents/MiVault
⚙️  Min score: 0.5
📊 Max sugerencias: 10

📖 Escaneando vault...
Encontrados 150 archivos .md
Cargadas 150 notas exitosamente

📊 Estadísticas:
  Total de notas: 150
  Con formato (_ko): 45
  Sin formato: 105

💾 Actualizando cache...

🧠 Entrenando modelo de similitud...
Entrenando vectorizador con 150 notas...
Vectorización completada

🔍 Analizando 45 notas formateadas...
  [1/45] Backpropagation
    ✓ Encontradas 7 similitudes
  [2/45] Python Basics
    ✓ Encontradas 5 similitudes
  [3/45] Machine Learning Intro
    - Sin similitudes suficientes
  ...

✍️  Actualizando frontmatter...

✅ Proceso completado:
  Total procesadas: 45
  Actualizadas exitosamente: 42
  Sin cambios: 3
  Errores: 0

============================================================
🎉 Análisis completado!
============================================================

💡 Abre tus notas en Obsidian para ver las sugerencias
   Las encontrarás en: _ko → relations → suggested_links
```

## 🔍 Cómo Funciona

### 1. Escaneo

```python
VaultScanner escanea:
├─ Todos los archivos .md
├─ Extrae frontmatter
├─ Identifica si tiene _ko
└─ Carga contenido y metadatos
```

### 2. Cálculo de Similitud

Se usan **4 niveles** de similitud:

| Nivel | Peso | Descripción |
|-------|------|-------------|
| **Metadata** | 25% | Misma carpeta/sección, tags compartidos |
| **Keywords** | 30% | Conceptos y keywords en común |
| **Semantic** | 30% | Similitud de contenido (TF-IDF) |
| **Explicit** | 15% | Ya existe link entre ellas |

**Score total**: Promedio ponderado de los 4 niveles.

### 3. Búsqueda Estratificada

Para cada nota formateada:

```
1. Buscar en misma CARPETA
   ↓ (si < 3 resultados)
2. Buscar en misma SECCIÓN
   ↓ (si < 5 resultados)
3. Buscar en VAULT completo
```

Esto encuentra conexiones cercanas primero.

### 4. Actualización

Solo para notas con `_ko`:

```yaml
_ko:
  relations:
    suggested_links:
      - note: "Nota Relacionada"
        score: 0.78
        reason: "Conceptos compartidos; Contenido similar"
      - note: "Otra Nota"
        score: 0.65
        reason: "Mismo contexto"
  analyzed: true
  last_analysis: "2024-02-07T15:30:00"
```

## 💾 Caché

El analizador usa SQLite para caché:

- **Ubicación**: `tu-vault/.obsidian/metadata_cache.db`
- **Propósito**: Evitar re-procesar notas sin cambios
- **Contenido**: 
  - Metadatos de notas
  - Hash de contenido
  - Conexiones detectadas

### Limpiar Caché

Si quieres forzar re-análisis completo:

```bash
# Opción 1: Usar --force
python analyzer.py --vault /path/to/vault --force

# Opción 2: Eliminar el archivo de caché
rm /path/to/vault/.obsidian/metadata_cache.db
```

## 📁 Estructura de Archivos

```
analyzer/
├── analyzer.py              # Script principal CLI
├── config.py               # Configuración
├── requirements.txt        # Dependencias
├── README.md              # Esta documentación
├── analyzer.log           # Log de ejecuciones
└── modules/
    ├── __init__.py
    ├── vault_scanner.py    # Escaneo de vault
    ├── cache_manager.py    # Caché SQLite
    ├── similarity.py       # Cálculo de similitudes
    └── frontmatter_updater.py  # Actualización de YAML
```

## ⚙️ Configuración Avanzada

Edita `config.py` para personalizar:

```python
# Threshold mínimo
MIN_SIMILARITY_SCORE = 0.5  # Cambiar a 0.6 o 0.7 para ser más estricto

# Máximo de sugerencias
MAX_SUGGESTIONS_PER_NOTE = 10  # Reducir a 5 para menos sugerencias

# Pesos de similitud
WEIGHTS = {
    'metadata': 0.25,
    'keywords': 0.30,
    'semantic': 0.30,
    'explicit': 0.15
}
```

## 🐛 Troubleshooting

### Error: "No module named 'frontmatter'"

```bash
pip install python-frontmatter
```

### Error: "Vault no encontrado"

Verifica la ruta:
```bash
# En Windows
python analyzer.py --vault "C:\Users\tu\Documents\MiVault"

# En Mac/Linux
python analyzer.py --vault "/Users/tu/Documents/MiVault"
```

### No se encuentran similitudes

1. Verifica que tienes notas formateadas:
   ```bash
   python analyzer.py --vault /path --stats-only
   ```

2. Reduce el threshold:
   ```bash
   python analyzer.py --vault /path --min-score 0.3
   ```

3. Usa modo verbose para ver detalles:
   ```bash
   python analyzer.py --vault /home/leonederic/Documentos/Code/nueva --verbose
   python analyzer.py --vault /home/leonederic/Documentos/Code/nueva --single-note "test-vault/AI/Prueba_individual2.md"
   ```
test-vault/Math/Prueba_individual2
Hiperparámetros
python analyzer.py --vault /path/vault --single-note "Hiperparámetros.md" --min-score 0.2 --verbose
### Performance lento

```

#Modo 1: Analizar UNA nota individual
# Básico
python analyzer.py --vault /ruta/vault --single-note "MiNota.md"

# Con threshold custom
python analyzer.py --vault /ruta/vault --single-note "MiNota.md" --min-score 0.15

# Verbose (ver scores detallados)
python analyzer.py --vault /ruta/vault --single-note "MiNota.md" --verbose

# Con más sugerencias
python analyzer.py --vault /ruta/vault --single-note "MiNota.md" --max-suggestions 15

#Modo 2: Analizar TODAS las notas formateadas

python analyzer.py --vault /home/leonederic/Documentos/Code/nueva --verbose    

# Básico
python analyzer.py --vault /ruta/vault

# Forzar re-análisis (ignorar cache)
python analyzer.py --vault /ruta/vault --force

# Solo estadísticas
python analyzer.py --vault /ruta/vault --stats-only

```

Con vaults muy grandes (1000+ notas):

1. El primer análisis será lento
2. Análisis posteriores usan caché (mucho más rápido)
3. Considera ejecutar solo cuando sea necesario
4. Usa `--stats-only` para verificar sin analizar

## 🔄 Workflow Recomendado

### Diario

```bash
# Ejecutar al final del día
python analyzer.py --vault /path/to/vault
```

### Semanal

```bash
# Re-análisis completo semanal
python analyzer.py --vault /path/to/vault --force
```

### Después de Formatear Notas Nuevas

```bash
# Análisis incremental (usa caché)
python analyzer.py --vault /path/to/vault
```

## 📊 Estadísticas

Ver estadísticas sin analizar:

```bash
python analyzer.py --vault /path/to/vault --stats-only
```

Output:
```
📊 Estadísticas:
  Total de notas: 150
  Con formato (_ko): 45
  Sin formato: 105

💾 Cache:
  Notas en cache: 150
  Conexiones guardadas: 312
```

## 🎯 Próximas Versiones

- [ ] Detección de duplicados
- [ ] Sugerencias de reorganización
- [ ] Exportar grafo de conexiones
- [ ] Visualizaciones con matplotlib
- [ ] Integración directa con plugin (Fase 3)

## 📄 Licencia

MIT

---

**Versión**: 1.0.0  
**Compatible con**: Knowledge Organizer Plugin v1.0.1+  
**Fase**: 2 - Analizador Python
