
package com.example.demo;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/workflows")
public class WorkflowController {

    private final WorkflowRepository workflowRepository;
    private final ServiceRepository serviceRepository;
    private final WorkflowServiceRepository workflowServiceRepository;

    public WorkflowController(
            WorkflowRepository workflowRepository,
            ServiceRepository serviceRepository,
            WorkflowServiceRepository workflowServiceRepository) {

        this.workflowRepository = workflowRepository;
        this.serviceRepository = serviceRepository;
        this.workflowServiceRepository = workflowServiceRepository;
    }

    // Create a workflow
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public WorkflowEntity createWorkflow(
            @RequestBody WorkflowEntity workflow) {

        if (workflow.getWorkflowId() == null ||
                workflow.getWorkflowId().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Workflow ID is required");
        }

        if (workflow.getName() == null ||
                workflow.getName().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Workflow name is required");
        }

        if (workflow.getPriority() == null ||
                workflow.getPriority() < 1 ||
                workflow.getPriority() > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Priority must be between 1 and 100");
        }

        if (workflowRepository.existsById(workflow.getWorkflowId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Workflow ID already exists");
        }

        workflow.setStatus(WorkflowStatus.DRAFT);
        return workflowRepository.save(workflow);
    }

    // Get all workflows
    @GetMapping
    public List<WorkflowEntity> getAllWorkflows() {
        return workflowRepository.findAll();
    }

    // Get one workflow
    @GetMapping("/{id}")
    public WorkflowEntity getWorkflow(@PathVariable String id) {
        return workflowRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Workflow not found"));
    }

    // Connect a service to a workflow
    @PostMapping("/{workflowId}/services")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public WorkflowServiceResponse addServiceToWorkflow(
            @PathVariable String workflowId,
            @RequestBody WorkflowServiceRequest request) {

        WorkflowEntity workflow = getWorkflow(workflowId);

        if (workflow.getStatus() == WorkflowStatus.READY) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot modify a READY workflow. Return it to DRAFT first.");
        }

        if (request.serviceId() == null ||
                request.serviceId().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Service ID is required");
        }

        ServiceEntity service = serviceRepository.findById(
                request.serviceId()
        ).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Service not found"));

        if (request.weight() == null ||
                !Double.isFinite(request.weight()) ||
                request.weight() <= 0 ||
                request.weight() > 1) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Weight must be greater than 0 and at most 1");
        }

        if (workflowServiceRepository
                .existsByWorkflow_WorkflowIdAndService_ServiceId(
                        workflowId, request.serviceId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Service is already connected to this workflow");
        }

        double currentTotal = workflowServiceRepository
                .findByWorkflow_WorkflowId(workflowId)
                .stream()
                .mapToDouble(WorkflowServiceEntity::getWeight)
                .sum();

        if (currentTotal + request.weight() > 1.000001) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Adding this service would make total workflow weight exceed 1.0");
        }

        WorkflowServiceEntity mapping = new WorkflowServiceEntity();
        mapping.setWorkflow(workflow);
        mapping.setService(service);
        mapping.setWeight(request.weight());

        WorkflowServiceEntity saved =
                workflowServiceRepository.save(mapping);

        return toResponse(saved, workflow);
    }

    // Get services connected to a workflow
    @GetMapping("/{workflowId}/services")
    public List<WorkflowServiceResponse> getWorkflowServices(
            @PathVariable String workflowId) {

        WorkflowEntity workflow = getWorkflow(workflowId);

        return workflowServiceRepository
                .findByWorkflow_WorkflowId(workflowId)
                .stream()
                .map(mapping -> toResponse(mapping, workflow))
                .toList();
    }

    // Finalize a workflow after checking its weights
    @PostMapping("/{workflowId}/finalize")
    @Transactional
    public WorkflowEntity finalizeWorkflow(
            @PathVariable String workflowId) {

        WorkflowEntity workflow = getWorkflow(workflowId);

        List<WorkflowServiceEntity> mappings =
                workflowServiceRepository
                        .findByWorkflow_WorkflowId(workflowId);

        if (mappings.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A workflow must contain at least one service");
        }

        double totalWeight = mappings.stream()
                .mapToDouble(WorkflowServiceEntity::getWeight)
                .sum();

        if (Math.abs(totalWeight - 1.0) > 0.000001) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Workflow weights must total exactly 1.0. Current total: "
                            + totalWeight);
        }

        workflow.setStatus(WorkflowStatus.READY);

        return workflowRepository.save(workflow);
    }

    // Convert entity to clean response DTO
    private WorkflowServiceResponse toResponse(
            WorkflowServiceEntity mapping,
            WorkflowEntity workflow) {

        return new WorkflowServiceResponse(
                mapping.getId(),
                workflow.getWorkflowId(),
                workflow.getName(),
                mapping.getService().getServiceId(),
                mapping.getService().getName(),
                mapping.getWeight()
        );
    }

    public record WorkflowServiceRequest(
            String serviceId,
            Double weight
    ) {}
}
