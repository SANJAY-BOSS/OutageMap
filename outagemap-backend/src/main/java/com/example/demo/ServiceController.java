
package com.example.demo;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/services")
public class ServiceController {

    private final ServiceRepository serviceRepository;

    public ServiceController(ServiceRepository serviceRepository) {
        this.serviceRepository = serviceRepository;
    }

    // Register a new service
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ServiceEntity createService(
            @Valid @RequestBody ServiceEntity service) {

        if (serviceRepository.existsById(service.getServiceId())) {
            throw new IllegalArgumentException(
                    "Service ID already exists: " + service.getServiceId()
            );
        }

        return serviceRepository.save(service);
    }

    // Retrieve all registered services
    @GetMapping
    public List<ServiceEntity> getAllServices() {
        return serviceRepository.findAll();
    }

    // Retrieve one service by ID
    @GetMapping("/{id}")
    public ServiceEntity getServiceById(@PathVariable String id) {
        return serviceRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Service not found: " + id
                        )
                );
    }
}
