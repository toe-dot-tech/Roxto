# Evaluator service

Python 3.11+ package for validating challenge metadata and calculating deterministic weighted scores.

## Install and test

```bash
python -m venv .venv
. .venv/bin/activate
pip install -e '.[test]'
pytest
```

The evaluator does not execute source code. It validates structured manifests and score inputs only.
