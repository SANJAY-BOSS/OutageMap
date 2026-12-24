
package com.example.demo;

import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.NotNull;

@Entity
@Table(name = "dependencies")
public class DependencyEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "provider_service_id", nullable = false)
    private ServiceEntity provider;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dependent_service_id", nullable = false)
    private ServiceEntity dependent;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private DependencyType type;

    @DecimalMin("0.0")
    @DecimalMax("1.0")
    @Column(nullable = false)
    private Double weight;

    @Column(name = "dependency_group", length = 100)
    private String dependencyGroup;

    public DependencyEntity() {
    }

    public Long getId() {
        return id;
    }

    public ServiceEntity getProvider() {
        return provider;
    }

    public void setProvider(ServiceEntity provider) {
        this.provider = provider;
    }

    public ServiceEntity getDependent() {
        return dependent;
    }

    public void setDependent(ServiceEntity dependent) {
        this.dependent = dependent;
    }

    public DependencyType getType() {
        return type;
    }

    public void setType(DependencyType type) {
        this.type = type;
    }

    public Double getWeight() {
        return weight;
    }

    public void setWeight(Double weight) {
        this.weight = weight;
    }

    public String getDependencyGroup() {
        return dependencyGroup;
    }

    public void setDependencyGroup(String dependencyGroup) {
        this.dependencyGroup = dependencyGroup;
    }
}
