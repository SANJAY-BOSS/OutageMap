
package com.example.demo;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

@RestController
@RequestMapping("/api/v1/dependencies")
public class DependencyController {

    private final DependencyRepository dependencyRepository;
    private final ServiceRepository serviceRepository;

    public DependencyController(
            DependencyRepository dependencyRepository,
            ServiceRepository serviceRepository) {
        this.dependencyRepository = dependencyRepository;
        this.serviceRepository = serviceRepository;
    }

    public record DependencyRequest(
            @NotBlank String providerServiceId,
            @NotBlank String dependentServiceId,
            @NotNull DependencyType type,
            @NotNull @DecimalMin("0.0") @DecimalMax("1.0") Double weight,
            String dependencyGroup
    ) {}

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DependencyEntity createDependency(
            @Valid @RequestBody DependencyRequest request) {

        if (request.providerServiceId().equals(request.dependentServiceId())) {
            throw new IllegalArgumentException(
                    "A service cannot depend on itself");
        }

        ServiceEntity provider = serviceRepository
                .findById(request.providerServiceId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Provider service not found"));

        ServiceEntity dependent = serviceRepository
                .findById(request.dependentServiceId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Dependent service not found"));

        if (request.type() == DependencyType.ALTERNATIVE
                && (request.dependencyGroup() == null
                || request.dependencyGroup().isBlank())) {
            throw new IllegalArgumentException(
                    "ALTERNATIVE dependencies require a group name");
        }

        DependencyEntity dependency = new DependencyEntity();
        dependency.setProvider(provider);
        dependency.setDependent(dependent);
        dependency.setType(request.type());
        dependency.setWeight(request.weight());
        dependency.setDependencyGroup(request.dependencyGroup());

        return dependencyRepository.save(dependency);
    }

    @GetMapping
    public List<DependencyEntity> getAllDependencies() {
        return dependencyRepository.findAll();
    }

    @GetMapping("/service/{serviceId}")
    public List<DependencyEntity> getDependenciesForService(
            @PathVariable String serviceId) {

        return dependencyRepository.findByDependent_ServiceId(serviceId);
    }
}
