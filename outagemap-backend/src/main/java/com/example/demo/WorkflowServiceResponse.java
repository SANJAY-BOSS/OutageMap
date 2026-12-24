
package com.example.demo;

public record WorkflowServiceResponse(
        Long id,
        String workflowId,
        String workflowName,
        String serviceId,
        String serviceName,
        Double weight
) {
}
