# LDR | Knowledge Organizer

<div align="center">

![Version](https://img.shields.io/badge/version-1.0.1-blue)
![Obsidian](https://img.shields.io/badge/Obsidian-1.0.0+-purple)
![License](https://img.shields.io/badge/license-MIT-green)

**Sistema inteligente de organización de notas para Obsidian**

Analiza, conecta y organiza tus notas automáticamente usando metadatos ocultos y algoritmos de similitud.

[Instalación](#-instalación) • [Características](#-características) • [Uso](#-uso) • [Documentación](#-documentación)

</div>

---

## Características

- **Análisis Inteligente**: Extrae conceptos, keywords y relaciones automáticamente
- **Conexiones Automáticas**: Encuentra notas similares sin esfuerzo
- **Metadatos Ocultos**: Sistema `_ko` que no contamina tu frontmatter
- **Búsqueda Global**: Encuentra similitudes en todo el vault
- **Cache SQLite**: Análisis rápidos después de la primera ejecución
- **Sin Panel Extra**: Sugerencias directas en las notas con callouts

## Instalación

### Método 1: Instalación Manual

1. **Descargar el plugin:**
   ```bash
   cd /path/to/vault/.obsidian/plugins
   git clone https://github.com/eric-rojas/ldr-knowledge-organizer
   cd ldr-knowledge-organizer
   ```

2. **Instalar dependencias Node:**
   ```bash
   npm install
   npm run build
   ```

3. **Instalar dependencias Python:**
   
   **Linux/Mac:**
   ```bash
   chmod +x install.sh
   ./install.sh
   ```
   
   **Windows:**
   ```bash
   install.bat
   ```

4. **Recargar Obsidian:**
   - Presiona `Ctrl+R` (Windows/Linux) o `Cmd+R` (Mac)
   - Ve a Settings → Community plugins
   - Activa "LDR | Knowledge Organizer"

### Método 2: Desde BRAT (para testing)

```
TBD - Próximamente
```

## Uso

### Comandos Disponibles (Ctrl+P)

**1. Analizar nota actual**
```
Formatea la nota y extrae metadatos
```

**2. Conectar nota actual**
```
Encuentra notas similares solo a esta nota
```

**3. Analizar todo el vault**
```
Analiza todas las notas formateadas del vault
```

### Marcar Conceptos Importantes

```markdown
Esto es ==concepto importante==     # 3x más peso
También ::otro concepto::           # 3x más peso
Usa #machinelearning #AI            # 45% peso en similitudes
```

### Ejemplo de Resultado

```markdown
---
title: Machine Learning
tags: [AI, python]
_ko:
  concepts:
    user_marked: [gradient descent, neural networks]
    auto_keywords: [training, model, data]
  relations:
    suggested_links:
      - note: "Deep Learning Basics"
        score: 0.78
---

<!-- KO_SUGGESTIONS -->
> [!example]- Knowledge Organizer
> *Suggestions automatically generated*
>
> - [[Deep Learning Basics]]
> - [[Neural Networks 101]]
> - [[Gradient Descent]]
<!-- KO_SUGGESTIONS_END -->

# Machine Learning

Tu contenido aquí...
```

## ⚙️ Configuración

Settings → LDR | Knowledge Organizer:

| Setting | Default | Descripción |
|---------|---------|-------------|
| Score mínimo | 0.12 | Umbral de similitud (0.0-1.0) |
| Máximo de sugerencias | 10 | Límite de notas relacionadas |
| Forzar re-análisis | ☐ | Ignorar caché |

## Algoritmo de Similitud

```python
WEIGHTS = {
    "keywords": 0.45,    # Conceptos marcados y tags
    "semantic": 0.40,    # Similitud TF-IDF del contenido
    "explicit": 0.10,    # Links [[]] existentes
    "metadata": 0.05,    # Carpeta/sección (muy bajo)
}
```

**El contenido real importa más que la ubicación.**

## Requisitos

- **Obsidian**: 1.0.0 o superior
- **Node.js**: 16.x o superior (solo para desarrollo)
- **Python**: 3.8 o superior
- **Espacio**: ~50MB (dependencias)

## Estructura del Proyecto

```
ldr-knowledge-organizer/
├── src/                    # Plugin TypeScript
│   ├── main.ts
│   ├── settings.ts
│   └── utils/
│       ├── python-executor.ts
│       └── ...
├── analyzer/               # Analizador Python
│   ├── analyzer.py
│   ├── config.py
│   └── modules/
│       ├── similarity.py
│       ├── vault_scanner.py
│       └── ...
├── install.sh              # Instalación Linux/Mac
├── install.bat             # Instalación Windows
├── manifest.json
└── README.md
```

## Desarrollo

### Setup del entorno:

```bash
# Clonar
git clone https://github.com/eric-rojas/ldr-knowledge-organizer
cd ldr-knowledge-organizer

# Node dependencies
npm install

# Python dependencies
cd analyzer
python -m venv .venv
source .venv/bin/activate  # Linux/Mac
# .venv\Scripts\activate   # Windows
pip install -r requirements.txt

# Compilar
npm run dev
```

### Hot Reload:
- Cambios en TypeScript: `Ctrl+R` en Obsidian
- Cambios en Python: Automático

## Solución de Problemas

### "Python no está instalado"
1. Descarga Python desde https://python.org
2. En Windows: Marca "Add Python to PATH"
3. Verifica: `python --version`

### "ModuleNotFoundError"
```bash
cd .obsidian/plugins/ldr-knowledge-organizer
./install.sh  # o install.bat en Windows
```

### "No aparecen sugerencias"
1. Formatea la nota: "Analizar nota actual"
2. Verifica campo `_ko` en frontmatter
3. Reduce `minScore` en Settings

## Roadmap

- [x] **Fase 1**: Plugin de formateo TypeScript
- [x] **Fase 2**: Analizador Python
- [x] **Fase 3**: Integración completa
- [ ] **Fase 4**: Mapas mentales (.canvas)
- [ ] **Fase 5**: Revisión espaciada

## Contribuir

Contributions bienvenidas! Por favor:

1. Fork el proyecto
2. Crea tu feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push al branch (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para más detalles.

## Soporte

- [GitHub Issues](https://github.com/eric-rojas/ldr-knowledge-organizer/issues)
- [Discussions](https://github.com/eric-rojas/ldr-knowledge-organizer/discussions)
- Email: [tu-email]

## Agradecimientos

- Comunidad de Obsidian por el feedback
- [scikit-learn](https://scikit-learn.org/) por los algoritmos de ML
- [python-frontmatter](https://github.com/eyeseast/python-frontmatter) por el parseo YAML

---

<div align="center">

**Hecho con ❤️ por [LDR_Dev](https://github.com/eric-rojas)**

⭐ Si te gusta este proyecto, dale una estrella!

</div>
