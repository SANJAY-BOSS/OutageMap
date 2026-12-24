
package com.example.demo;

import jakarta.persistence.*;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

@Entity
@Table(name = "services")
public class ServiceEntity {

    @Id
    @Column(name = "service_id", length = 50)
    private String serviceId;

    @NotBlank
    @Column(nullable = false, length = 100)
    private String name;

    @Column(length = 500)
    private String description;

    @Min(1)
    @Max(100)
    @Column(nullable = false)
    private Integer criticality;

    @Min(1)
    @Column(name = "recovery_minutes", nullable = false)
    private Integer recoveryMinutes;

    public ServiceEntity() {
    }

    public ServiceEntity(
            String serviceId,
            String name,
            String description,
            Integer criticality,
            Integer recoveryMinutes) {
        this.serviceId = serviceId;
        this.name = name;
        this.description = description;
        this.criticality = criticality;
        this.recoveryMinutes = recoveryMinutes;
    }

    public String getServiceId() {
        return serviceId;
    }

    public void setServiceId(String serviceId) {
        this.serviceId = serviceId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Integer getCriticality() {
        return criticality;
    }

    public void setCriticality(Integer criticality) {
        this.criticality = criticality;
    }

    public Integer getRecoveryMinutes() {
        return recoveryMinutes;
    }

    public void setRecoveryMinutes(Integer recoveryMinutes) {
        this.recoveryMinutes = recoveryMinutes;
    }
}
