
package com.example.demo;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "simulation_history")
public class SimulationHistoryEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "failed_services", nullable = false, columnDefinition = "TEXT")
    private String failedServices;

    @Column(name = "business_impact")
    private Double businessImpact;

    @Column(length = 30)
    private String severity;

    @Column(name = "simulation_result", nullable = false, columnDefinition = "TEXT")
    private String simulationResult;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public SimulationHistoryEntity() {
    }

    @PrePersist
    public void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    public Long getId() {
        return id;
    }

    public String getFailedServices() {
        return failedServices;
    }

    public void setFailedServices(String failedServices) {
        this.failedServices = failedServices;
    }

    public Double getBusinessImpact() {
        return businessImpact;
    }

    public void setBusinessImpact(Double businessImpact) {
        this.businessImpact = businessImpact;
    }

    public String getSeverity() {
        return severity;
    }

    public void setSeverity(String severity) {
        this.severity = severity;
    }

    public String getSimulationResult() {
        return simulationResult;
    }

    public void setSimulationResult(String simulationResult) {
        this.simulationResult = simulationResult;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
