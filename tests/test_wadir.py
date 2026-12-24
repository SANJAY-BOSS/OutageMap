import pytest

from wadir import Dependency, DependencyType, Service, ServiceState, Workflow, WADIREngine
from sample_data import build_engine


def test_authentication_failure_expected_impact():
    result = build_engine().simulate(["S1"])
    assert result.affected_services == ["S1", "S2", "S3"]
    assert result.workflow_disruption == {"W1": 1.0, "W2": 0.5, "W3": 0.0, "W4": 0.0}
    assert result.business_impact == 56.0
    assert result.severity == "High"


def test_both_database_providers_failure():
    result = build_engine().simulate(["S4", "S5"])
    assert set(result.affected_services) == {"S2", "S3", "S4", "S5", "S6"}
    assert result.workflow_disruption == {"W1": 0.5, "W2": 0.5, "W3": 0.0, "W4": 0.0}
    assert result.business_impact == 38.0
    assert result.severity == "Moderate"


def test_authentication_and_payment_failure():
    result = build_engine().simulate(["S1", "S7"])
    assert set(result.affected_services) == {"S1", "S2", "S3", "S7"}
    assert result.workflow_disruption == {"W1": 1.0, "W2": 0.8, "W3": 0.0, "W4": 0.0}
    assert result.business_impact == 68.0


def test_one_database_provider_failure_uses_alternative():
    result = build_engine().simulate(["S4"])
    assert result.states["S6"] == ServiceState.AVAILABLE
    assert result.states["S3"] == ServiceState.AVAILABLE
    assert result.states["S2"] == ServiceState.AVAILABLE


def test_optional_dependency_causes_degradation_not_failure():
    result = build_engine().simulate(["S8"])
    assert result.states["S2"] == ServiceState.DEGRADED
    assert result.states["S2"] != ServiceState.UNAVAILABLE
    assert result.workflow_disruption["W1"] == pytest.approx(0.1)


def test_email_failure_propagates_to_notifications_only():
    result = build_engine().simulate(["S9"])
    assert result.states["S10"] == ServiceState.UNAVAILABLE
    assert result.workflow_disruption["W3"] == 1.0
    assert result.workflow_disruption["W1"] == 0.0


def test_recovery_plan_for_auth_and_payment():
    plan = build_engine().recovery_plan(["S1", "S7"])
    assert [step.service_id for step in plan] == ["S1", "S7"]
    assert plan[0].impact_before == 68.0
    assert plan[0].impact_after == 42.0
    assert plan[0].impact_reduction == 26.0
    assert plan[1].impact_after == 0.0


def test_cycle_is_rejected():
    services = [Service("A", "A", 50, 5), Service("B", "B", 50, 5)]
    deps = [Dependency("A", "B", DependencyType.REQUIRED), Dependency("B", "A", DependencyType.REQUIRED)]
    workflows = [Workflow("W", "Workflow", 50, {"A": 1.0})]
    with pytest.raises(ValueError, match="cycle"):
        WADIREngine(services, deps, workflows)


def test_unknown_failed_service_is_rejected():
    with pytest.raises(ValueError, match="Unknown failed services"):
        build_engine().simulate(["S99"])


def test_workflow_weights_must_sum_to_one():
    services = [Service("A", "A", 50, 5)]
    workflows = [Workflow("W", "Workflow", 50, {"A": 0.7})]
    with pytest.raises(ValueError, match="must sum to 1"):
        WADIREngine(services, [], workflows)


def test_recovery_plan_respects_required_prerequisite_order():
    services = [
        Service("DB", "Database", 80, 5),
        Service("API", "API", 90, 5),
    ]
    deps = [Dependency("DB", "API", DependencyType.REQUIRED)]
    workflows = [Workflow("W", "Workflow", 100, {"DB": 0.5, "API": 0.5})]
    engine = WADIREngine(services, deps, workflows)
    plan = engine.recovery_plan(["DB", "API"])
    assert [step.service_id for step in plan] == ["DB", "API"]
