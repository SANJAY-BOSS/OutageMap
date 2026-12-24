# OutageMap – WADIR Core Engine v1

A deterministic simulation prototype for Workflow-Aware Dependency Impact and Recovery (WADIR).

## Requirements
- Python 3.11 recommended (the code uses standard language features compatible with Python 3.11+)
- NetworkX 3.4+
- pytest 8+

## Setup (Windows PowerShell)
```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

If Python 3.11 is not installed, use `python -m venv .venv` with a supported Python version.

## Run sample scenarios
```powershell
python main.py
```

## Run automated tests
```powershell
pytest -v
```

## Model conventions
- Edge direction is dependency/provider -> dependent service.
- Required dependencies: every required provider must be available.
- Optional dependencies: provider failure degrades the dependent service; it does not make it unavailable.
- Alternative dependencies: at least one provider in each named group must be non-unavailable.
- The dependency graph must be a DAG; cycles are rejected.
- Workflow service weights must sum to 1 for each workflow.
- Workflow disruption is 0 for available, 1 for unavailable, and 0.2 for degraded services by default.
- Recovery planning reorders the initially failed/root services. Dependent services recover automatically when their dependency conditions become satisfied.

## Scope and limitations
This is a synthetic, deterministic simulation. It does not monitor real cloud services, estimate actual revenue loss, or guarantee an optimal recovery schedule. Dependency weights are stored for future extensions and are not currently used as failure probabilities. The recovery heuristic maximizes marginal reduction in the configured business impact score per estimated recovery minute among the remaining initial failures.
