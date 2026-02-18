# Contributing to LDR | Knowledge Organizer

¡Gracias por tu interés en contribuir! Este documento te guiará en el proceso.

## 🚀 Cómo Contribuir

### Reportar Bugs

Si encuentras un bug:

1. Verifica que no exista ya en [Issues](https://github.com/eric-rojas/ldr-knowledge-organizer/issues)
2. Crea un nuevo issue con:
   - Título descriptivo
   - Pasos para reproducir
   - Comportamiento esperado vs actual
   - Screenshots si aplica
   - Versión de Obsidian y sistema operativo

### Sugerir Features

Para nuevas características:

1. Abre un issue con el tag `enhancement`
2. Describe el problema que resuelve
3. Explica tu solución propuesta
4. Discute alternativas consideradas

### Pull Requests

1. **Fork** el repositorio
2. **Crea un branch** desde `main`:
   ```bash
   git checkout -b feature/mi-nueva-feature
   ```
3. **Haz tus cambios**:
   - Sigue el estilo de código existente
   - Añade tests si es posible
   - Actualiza documentación si es necesario
4. **Commit** tus cambios:
   ```bash
   git commit -m "feat: añade nueva funcionalidad X"
   ```
5. **Push** al branch:
   ```bash
   git push origin feature/mi-nueva-feature
   ```
6. **Abre un Pull Request**

## 📝 Estilo de Código

### TypeScript

```typescript
// Usar interfaces para tipos
interface MyInterface {
    prop: string;
}

// Nombres descriptivos
function calculateSimilarity() { ... }

// Comentarios cuando sea necesario
/**
 * Calcula similitud entre dos notas
 * @param noteA Primera nota
 * @param noteB Segunda nota
 */
```

### Python

```python
# PEP 8
def calculate_similarity(note_a: Dict, note_b: Dict) -> float:
    """
    Calcula similitud entre dos notas.
    
    Args:
        note_a: Primera nota
        note_b: Segunda nota
        
    Returns:
        Score de similitud (0.0 - 1.0)
    """
    pass
```

## 🧪 Testing

Antes de hacer PR:

```bash
# TypeScript
npm run build

# Python
cd analyzer
source .venv/bin/activate
python analyzer.py --vault /path/test-vault --stats-only
```

## 📋 Commit Messages

Usamos [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: añade nueva característica
fix: corrige bug
docs: actualiza documentación
style: cambios de formato
refactor: refactorización de código
test: añade tests
chore: tareas de mantenimiento
```

## 🌿 Branch Strategy

- `main`: Producción estable
- `develop`: Development branch
- `feature/xxx`: Nuevas características
- `fix/xxx`: Bug fixes
- `docs/xxx`: Solo documentación

## ⚡ Áreas de Contribución

### Prioridades Alta:
- [ ] Tests automatizados
- [ ] Documentación en español
- [ ] Optimización de performance
- [ ] Soporte para más idiomas

### Features Planeadas:
- [ ] Mapas mentales (.canvas)
- [ ] Sistema de revisión espaciada
- [ ] Export/Import de configuraciones
- [ ] Dashboard de estadísticas

### Mejoras Welcome:
- Mejorar algoritmo de similitud
- UI/UX improvements
- Traducción a otros idiomas
- Ejemplos y tutoriales

## 📞 Comunicación

- GitHub Issues: Para bugs y features
- Discussions: Para preguntas y ideas
- Discord: [TBD]

## 📜 Código de Conducta

- Sé respetuoso y constructivo
- Acepta feedback constructivo
- Enfócate en lo mejor para el proyecto
- Ayuda a otros contributors

---

¡Gracias por contribuir! 🎉
