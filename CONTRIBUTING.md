# Contributing to LDR | Knowledge Organizer

Thank you for your interest in contributing! This document will guide you through the process.

## How to Contribute

### Reporting Bugs

If you find a bug:

1. Check that it doesn't already exist in [Issues](https://github.com/ldr-devx/ldr-knowledge-organizer/issues)
2. Create a new issue with:
   - Descriptive title
   - Steps to reproduce
   - Expected vs actual behavior
   - Screenshots if applicable
   - Obsidian version and operating system

### Suggesting Features

For new features:

1. Open an issue with the `enhancement` tag
2. Describe the problem it solves
3. Explain your proposed solution
4. Discuss alternatives considered

### Pull Requests

1. **Fork** the repository
2. **Create a branch** from `main`:
   ```bash
   git checkout -b feature/my-new-feature
   ```
3. **Make your changes**:
   - Follow the existing code style
   - Add tests if possible
   - Update documentation if necessary
4. **Commit** your changes:
   ```bash
   git commit -m "feat: add new functionality X"
   ```
5. **Push** to the branch:
   ```bash
   git push origin feature/my-new-feature
   ```
6. **Open a Pull Request**

## Code Style

### TypeScript

```typescript
// Use interfaces for types
interface MyInterface {
    prop: string;
}

// Descriptive names
function calculateSimilarity() { ... }

// Comments when necessary
/**
 * Calculates similarity between two notes
 * @param noteA First note
 * @param noteB Second note
 */
```

### Python

```python
# PEP 8
def calculate_similarity(note_a: Dict, note_b: Dict) -> float:
    """
    Calculates similarity between two notes.
    
    Args:
        note_a: First note
        note_b: Second note
        
    Returns:
        Similarity score (0.0 - 1.0)
    """
    pass
```

## Testing

Before submitting a PR:

```bash
# TypeScript
npm run build

# Python
cd analyzer
source .venv/bin/activate
python analyzer.py --vault /path/test-vault --stats-only
```

## Commit Messages

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add new feature
fix: fix bug
docs: update documentation
style: formatting changes
refactor: code refactoring
test: add tests
chore: maintenance tasks
```

## Branch Strategy

- `main`: Stable production
- `develop`: Development branch
- `feature/xxx`: New features
- `fix/xxx`: Bug fixes
- `docs/xxx`: Documentation only

## Areas of Contribution

### High Priority:
- [ ] Automated tests
- [ ] Documentation in Spanish
- [ ] Performance optimization
- [ ] Support for more languages

### Planned Features:
- [ ] Mind maps (.canvas)
- [ ] Spaced repetition system
- [ ] Export/Import configurations
- [ ] Statistics dashboard

### Improvements Welcome:
- Improve similarity algorithm
- UI/UX improvements
- Translation to other languages
- Examples and tutorials

## Communication

- GitHub Issues: For bugs and features
- Discussions: For questions and ideas
- Discord: [TBD]

## Code of Conduct

- Be respectful and constructive
- Accept constructive feedback
- Focus on what's best for the project
- Help other contributors

---

Thank you for contributing!
