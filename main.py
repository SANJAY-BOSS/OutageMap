from sample_data import build_engine


def show_scenario(title: str, failures: list[str]) -> None:
    engine = build_engine()
    result = engine.simulate(failures)
    print(f"\n=== {title} ===")
    print("Initial failures:", ", ".join(failures))
    print("Service states:")
    for sid, state in result.states.items():
        print(f"  {sid}: {state.value}")
    print("Workflow disruption:")
    for wid, disruption in result.workflow_disruption.items():
        print(f"  {wid}: {disruption:.0%}")
    print(f"Business impact: {result.business_impact:.2f}/100 ({result.severity})")
    print("Affected services:", ", ".join(result.affected_services) or "None")


if __name__ == "__main__":
    show_scenario("Scenario A: Authentication failure", ["S1"])
    show_scenario("Scenario B: Both databases fail", ["S4", "S5"])
    show_scenario("Scenario C: Authentication and Payment fail", ["S1", "S7"])
    print("\n=== Recovery plan for Scenario C ===")
    for index, step in enumerate(build_engine().recovery_plan(["S1", "S7"]), start=1):
        print(f"{index}. {step.service_name}: BI {step.impact_before:.2f} -> {step.impact_after:.2f}; "
              f"reduction={step.impact_reduction:.2f}; score={step.score:.4f}")
