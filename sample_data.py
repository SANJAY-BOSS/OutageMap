from wadir import Dependency, DependencyType, Service, Workflow, WADIREngine

SERVICES = [
    Service("S1", "Authentication", 95, 10),
    Service("S2", "Customer Portal", 90, 15),
    Service("S3", "Order API", 100, 20),
    Service("S4", "Primary Database", 100, 10),
    Service("S5", "Backup Database", 85, 15),
    Service("S6", "Inventory Service", 90, 12),
    Service("S7", "Payment Gateway", 100, 15),
    Service("S8", "Recommendation Engine", 30, 8),
    Service("S9", "Email Provider", 45, 5),
    Service("S10", "Notification Service", 50, 7),
]

DEPENDENCIES = [
    Dependency("S1", "S2", DependencyType.REQUIRED, 1.0),
    Dependency("S1", "S3", DependencyType.REQUIRED, 0.9),
    Dependency("S4", "S6", DependencyType.ALTERNATIVE, 1.0, "DB_PROVIDER"),
    Dependency("S5", "S6", DependencyType.ALTERNATIVE, 1.0, "DB_PROVIDER"),
    Dependency("S6", "S3", DependencyType.REQUIRED, 0.9),
    Dependency("S7", "S3", DependencyType.REQUIRED, 1.0),
    Dependency("S3", "S2", DependencyType.REQUIRED, 1.0),
    Dependency("S8", "S2", DependencyType.OPTIONAL, 0.2),
    Dependency("S9", "S10", DependencyType.REQUIRED, 1.0),
]

WORKFLOWS = [
    Workflow("W1", "Customer Login", 90, {"S1": 0.5, "S2": 0.5}),
    Workflow("W2", "Order Checkout", 100, {"S1": 0.2, "S3": 0.3, "S6": 0.2, "S7": 0.3}),
    Workflow("W3", "Notifications", 40, {"S10": 1.0}),
    Workflow("W4", "Recommendations", 20, {"S8": 1.0}),
]


def build_engine() -> WADIREngine:
    return WADIREngine(SERVICES, DEPENDENCIES, WORKFLOWS)
