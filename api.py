
from typing import List, Optional

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from sample_data import build_engine
from wadir import (
    Dependency,
    DependencyType,
    Service,
    Workflow,
    WADIREngine,
)


app = FastAPI(
    title="OutageMap WADIR API",
    description="Workflow-Aware Dependency Impact and Recovery Engine",
    version="1.1.0",
)


# -----------------------------
# Request models
# -----------------------------

class ServiceInput(BaseModel):
    id: str
    name: str
    criticality: float
    recovery_minutes: float


class DependencyInput(BaseModel):
    provider: str
    dependent: str
    kind: str
    weight: float = 1.0
    group: Optional[str] = None


class WorkflowInput(BaseModel):
    id: str
    name: str
    priority: float
    service_weights: dict[str, float]


class SimulationRequest(BaseModel):
    failures: List[str] = Field(
        ...,
        min_length=1,
        description="Service IDs that should initially fail",
        examples=[["S1"], ["S4", "S5"]],
    )

    # These fields are optional to preserve existing API tests.
    services: Optional[List[ServiceInput]] = None
    dependencies: Optional[List[DependencyInput]] = None
    workflows: Optional[List[WorkflowInput]] = None


# -----------------------------
# Engine construction
# -----------------------------

def build_engine_from_request(request: SimulationRequest) -> WADIREngine:

    supplied_data = [
        request.services,
        request.dependencies,
        request.workflows,
    ]

    # If no database data is supplied, use the existing sample dataset.
    if all(item is None for item in supplied_data):
        return build_engine()

    # Do not allow incomplete database configurations.
    if any(item is None for item in supplied_data):
        raise ValueError(
            "Services, dependencies and workflows must all be supplied together"
        )

    services = [
        Service(
            id=item.id,
            name=item.name,
            criticality=item.criticality,
            recovery_minutes=item.recovery_minutes,
        )
        for item in request.services
    ]

    dependencies = [
        Dependency(
            provider=item.provider,
            dependent=item.dependent,
            kind=DependencyType(item.kind.lower()),
            weight=item.weight,
            group=item.group,
        )
        for item in request.dependencies
    ]

    workflows = [
        Workflow(
            id=item.id,
            name=item.name,
            priority=item.priority,
            service_weights=item.service_weights,
        )
        for item in request.workflows
    ]

    return WADIREngine(
        services=services,
        dependencies=dependencies,
        workflows=workflows,
    )


# -----------------------------
# Basic endpoints
# -----------------------------

@app.get("/")
def home():
    return {
        "message": "OutageMap WADIR API is running",
        "version": "1.1.0",
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


# -----------------------------
# Simulation endpoint
# -----------------------------

@app.post("/api/v1/simulate")
def simulate(request: SimulationRequest):

    try:
        engine = build_engine_from_request(request)

        result = engine.simulate(request.failures)

        return {
            "initial_failures": request.failures,
            "service_states": {
                sid: state.value
                for sid, state in result.states.items()
            },
            "workflow_disruption": result.workflow_disruption,
            "business_impact": result.business_impact,
            "severity": result.severity,
            "affected_services": result.affected_services,
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )


# -----------------------------
# Recovery-plan endpoint
# -----------------------------

@app.post("/api/v1/recovery-plan")
def recovery_plan(request: SimulationRequest):

    try:
        engine = build_engine_from_request(request)

        steps = engine.recovery_plan(request.failures)

        return {
            "initial_failures": request.failures,
            "recovery_plan": [
                {
                    "step": index,
                    "service_id": item.service_id,
                    "service_name": item.service_name,
                    "recovery_minutes": item.recovery_minutes,
                    "impact_before": item.impact_before,
                    "impact_after": item.impact_after,
                    "impact_reduction": item.impact_reduction,
                    "score": item.score,
                }
                for index, item in enumerate(steps, start=1)
            ],
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )
