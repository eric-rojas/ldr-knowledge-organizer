# 🚀 Inicio Rápido - Analizador Python

## ⏱️ En 5 Minutos

### 1️⃣ Instalar (1 minuto)

```bash
cd analyzer
pip install -r requirements.txt
```

### 2️⃣ Ejecutar (1 minuto)

```bash
python analyzer.py --vault /ruta/a/tu/vault
```

### 3️⃣ Ver Resultados (3 minutos)

Abre Obsidian y revisa tus notas formateadas.

Expande el campo `_ko` → `relations` → `suggested_links`:

```yaml
_ko:
  relations:
    suggested_links:
      - note: "Nota Relacionada"
        score: 0.78
        reason: "Conceptos compartidos"
```

## ✅ Verificación Rápida

### ¿Funciona?

```bash
python analyzer.py --help
```

Deberías ver la ayuda.

### ¿Cuántas notas formateadas tengo?

```bash
python analyzer.py --vault /ruta/vault --stats-only
```

Output:
```
Total de notas: 100
Con formato (_ko): 25    ← Estas recibirán sugerencias
Sin formato: 75          ← Estas solo ayudan a calcular similitudes
```

## 🎯 Comandos Más Usados

### Análisis Normal

```bash
python analyzer.py --vault /ruta/vault
```

Usa caché, rápido, ideal para uso diario.

### Re-análisis Completo

```bash
python analyzer.py --vault /ruta/vault --force
```

Ignora caché, analiza todo de nuevo.

### Ser Más Estricto

```bash
python analyzer.py --vault /ruta/vault --min-score 0.7
```

Solo sugerencias muy similares (score > 0.7).

### Menos Sugerencias

```bash
python analyzer.py --vault /ruta/vault --max-suggestions 3
```

Máximo 3 sugerencias por nota.

## ❓ FAQ Rápido

**P: ¿Modifica mis notas sin `_ko`?**  
R: NO. Solo lee su contenido, nunca las modifica.

**P: ¿Puedo ejecutarlo varias veces?**  
R: SÍ. Es seguro ejecutarlo cuantas veces quieras.

**P: ¿Es lento?**  
R: Primera vez sí, después usa caché y es rápido.

**P: ¿Dónde están las sugerencias?**  
R: En Obsidian, campo `_ko` → `relations` → `suggested_links`

## 🔧 Problemas Comunes

### "No module named X"

```bash
pip install -r requirements.txt
```

### "No se encontraron notas formateadas"

1. Usa el plugin de Obsidian primero
2. Formatea al menos algunas notas
3. Ejecuta el analizador

### "Vault no encontrado"

Verifica la ruta:
```bash
ls /ruta/que/pusiste  # Mac/Linux
dir C:\ruta\que\pusiste  # Windows
```

## 📖 Siguiente Paso

Lee el [README.md](README.md) completo para:
- Entender cómo funciona
- Opciones avanzadas
- Configuración
- Troubleshooting detallado

---

**¿Listo?** → `python analyzer.py --vault /tu/vault` 🚀
