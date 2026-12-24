"""WADIR v1: Workflow-Aware Dependency Impact and Recovery.

Graph convention: dependency/provider -> dependent service.
This is a deterministic simulation engine, not a live monitoring system.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Iterable

import networkx as nx


class DependencyType(str, Enum):
    REQUIRED = "required"
    OPTIONAL = "optional"
    ALTERNATIVE = "alternative"


class ServiceState(str, Enum):
    AVAILABLE = "available"
    DEGRADED = "degraded"
    UNAVAILABLE = "unavailable"


@dataclass(frozen=True)
class Service:
    id: str
    name: str
    criticality: float
    recovery_minutes: float


@dataclass(frozen=True)
class Dependency:
    provider: str
    dependent: str
    kind: DependencyType
    weight: float = 1.0
    group: str | None = None


@dataclass(frozen=True)
class Workflow:
    id: str
    name: str
    priority: float
    # service_id -> fraction of workflow functionality attributed to service
    service_weights: dict[str, float]


@dataclass
class SimulationResult:
    states: dict[str, ServiceState]
    workflow_disruption: dict[str, float]
    business_impact: float
    severity: str
    affected_services: list[str]


@dataclass
class RecoveryStep:
    service_id: str
    service_name: str
    recovery_minutes: float
    impact_before: float
    impact_after: float
    impact_reduction: float
    score: float


class WADIREngine:
    def __init__(self, services: Iterable[Service], dependencies: Iterable[Dependency], workflows: Iterable[Workflow]):
        self.services = {s.id: s for s in services}
        self.dependencies = list(dependencies)
        self.workflows = list(workflows)
        self.graph = nx.DiGraph()
        self._validate_and_build()

    def _validate_and_build(self) -> None:
        if not self.services:
            raise ValueError("At least one service is required")
        for s in self.services.values():
            if not s.id or not s.name:
                raise ValueError("Service id and name must be non-empty")
            if not 0 <= s.criticality <= 100:
                raise ValueError(f"Criticality for {s.id} must be between 0 and 100")
            if s.recovery_minutes <= 0:
                raise ValueError(f"Recovery time for {s.id} must be greater than zero")
            self.graph.add_node(s.id)

        seen_edges: set[tuple[str, str, str, str | None]] = set()
        for d in self.dependencies:
            if d.provider not in self.services or d.dependent not in self.services:
                raise ValueError(f"Unknown service in dependency {d.provider}->{d.dependent}")
            if d.provider == d.dependent:
                raise ValueError("Self-dependencies are not allowed")
            if not 0 <= d.weight <= 1:
                raise ValueError("Dependency weight must be between 0 and 1")
            if d.kind == DependencyType.ALTERNATIVE and not d.group:
                raise ValueError("Alternative dependencies must have a group name")
            if d.kind != DependencyType.ALTERNATIVE and d.group:
                raise ValueError("Only alternative dependencies may specify a group")
            key = (d.provider, d.dependent, d.kind.value, d.group)
            if key in seen_edges:
                raise ValueError(f"Duplicate dependency: {key}")
            seen_edges.add(key)
            self.graph.add_edge(d.provider, d.dependent, kind=d.kind, weight=d.weight, group=d.group)

        if not nx.is_directed_acyclic_graph(self.graph):
            cycle = nx.find_cycle(self.graph)
            raise ValueError(f"Dependency cycle detected: {cycle}")

        for w in self.workflows:
            if not 0 <= w.priority <= 100:
                raise ValueError(f"Workflow priority for {w.id} must be between 0 and 100")
            if not w.service_weights:
                raise ValueError(f"Workflow {w.id} must contain at least one service")
            if any(sid not in self.services for sid in w.service_weights):
                raise ValueError(f"Workflow {w.id} references an unknown service")
            if any(weight < 0 for weight in w.service_weights.values()):
                raise ValueError(f"Workflow {w.id} has a negative service weight")
            total = sum(w.service_weights.values())
            if abs(total - 1.0) > 1e-8:
                raise ValueError(f"Workflow weights for {w.id} must sum to 1 (got {total})")

    def propagate(self, initial_failures: Iterable[str]) -> dict[str, ServiceState]:
        failed = set(initial_failures)
        unknown = failed - self.services.keys()
        if unknown:
            raise ValueError(f"Unknown failed services: {sorted(unknown)}")

        states = {sid: ServiceState.AVAILABLE for sid in self.services}
        for sid in failed:
            states[sid] = ServiceState.UNAVAILABLE

        # Topological order guarantees every provider is evaluated before its dependents.
        for sid in nx.topological_sort(self.graph):
            if sid in failed:
                continue
            incoming = list(self.graph.in_edges(sid, data=True))
            required = [(u, d) for u, _, d in incoming if d["kind"] == DependencyType.REQUIRED]
            optional = [(u, d) for u, _, d in incoming if d["kind"] == DependencyType.OPTIONAL]
            alternatives: dict[str, list[str]] = {}
            for u, _, data in incoming:
                if data["kind"] == DependencyType.ALTERNATIVE:
                    alternatives.setdefault(data["group"], []).append(u)

            required_blocked = any(states[u] != ServiceState.AVAILABLE for u, _ in required)
            alternative_blocked = any(
                not any(states[u] != ServiceState.UNAVAILABLE for u in providers)
                for providers in alternatives.values()
            )
            if required_blocked or alternative_blocked:
                states[sid] = ServiceState.UNAVAILABLE
            elif any(states[u] != ServiceState.AVAILABLE for u, _ in optional):
                states[sid] = ServiceState.DEGRADED

        return states

    def assess_workflows(self, states: dict[str, ServiceState], degraded_fraction: float = 0.2) -> tuple[dict[str, float], float, str]:
        if not 0 <= degraded_fraction <= 1:
            raise ValueError("degraded_fraction must be between 0 and 1")
        disruptions: dict[str, float] = {}
        weighted_total = 0.0
        priority_total = 0.0
        for w in self.workflows:
            disruption = 0.0
            for sid, weight in w.service_weights.items():
                state = states[sid]
                fraction = 1.0 if state == ServiceState.UNAVAILABLE else degraded_fraction if state == ServiceState.DEGRADED else 0.0
                disruption += weight * fraction
            disruptions[w.id] = disruption
            weighted_total += w.priority * disruption
            priority_total += w.priority

        impact = 0.0 if priority_total == 0 else 100.0 * weighted_total / priority_total
        severity = "Low" if impact < 20 else "Moderate" if impact < 40 else "High" if impact < 70 else "Critical"
        return disruptions, round(impact, 2), severity

    def simulate(self, initial_failures: Iterable[str], degraded_fraction: float = 0.2) -> SimulationResult:
        states = self.propagate(initial_failures)
        disruptions, impact, severity = self.assess_workflows(states, degraded_fraction)
        affected = [sid for sid, state in states.items() if state != ServiceState.AVAILABLE]
        return SimulationResult(states, disruptions, impact, severity, affected)

    def recovery_plan(self, initial_failures: Iterable[str], degraded_fraction: float = 0.2) -> list[RecoveryStep]:
        """Greedy plan for restoring the initially failed/root services.

        Dependent services recover automatically when their prerequisites become
        available. Each candidate is scored by marginal BI reduction / recovery time.
        """
        roots = set(initial_failures)
        if roots - self.services.keys():
            raise ValueError(f"Unknown failed services: {sorted(roots - self.services.keys())}")
        current_failed = set(roots)
        steps: list[RecoveryStep] = []

        while current_failed:
            current = self.simulate(current_failed, degraded_fraction)
            candidates: list[RecoveryStep] = []
            # A failed service is eligible only when its required prerequisites
            # and at least one provider in each alternative group are restored.
            eligible: list[str] = []
            for sid in current_failed:
                incoming = list(self.graph.in_edges(sid, data=True))
                required_providers = [u for u, _, d in incoming if d["kind"] == DependencyType.REQUIRED]
                alternative_groups: dict[str, list[str]] = {}
                for u, _, d in incoming:
                    if d["kind"] == DependencyType.ALTERNATIVE:
                        alternative_groups.setdefault(d["group"], []).append(u)
                required_ready = all(current.states[u] == ServiceState.AVAILABLE for u in required_providers)
                alternatives_ready = all(
                    any(current.states[u] != ServiceState.UNAVAILABLE for u in providers)
                    for providers in alternative_groups.values()
                )
                if required_ready and alternatives_ready:
                    eligible.append(sid)

            if not eligible:
                raise ValueError("No failed service is currently eligible for recovery; check dependency constraints")

            for sid in eligible:
                hypothetical_failed = current_failed - {sid}
                after = self.simulate(hypothetical_failed, degraded_fraction)
                reduction = max(0.0, current.business_impact - after.business_impact)
                minutes = self.services[sid].recovery_minutes
                candidates.append(RecoveryStep(
                    service_id=sid,
                    service_name=self.services[sid].name,
                    recovery_minutes=minutes,
                    impact_before=current.business_impact,
                    impact_after=after.business_impact,
                    impact_reduction=round(reduction, 2),
                    score=round(reduction / minutes, 4),
                ))
            # Deterministic tie-break: higher service criticality, then service id.
            selected = max(candidates, key=lambda x: (x.score, self.services[x.service_id].criticality, x.service_id))
            steps.append(selected)
            current_failed.remove(selected.service_id)

        return steps
