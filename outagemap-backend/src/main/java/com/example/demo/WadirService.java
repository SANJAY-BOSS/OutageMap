
package com.example.demo;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class WadirService {

    private static final String PYTHON_URL =
            "http://127.0.0.1:8000";

    private final HttpClient httpClient;
    private final ServiceRepository serviceRepository;
    private final DependencyRepository dependencyRepository;
    private final WorkflowRepository workflowRepository;
    private final WorkflowServiceRepository workflowServiceRepository;
    private final SimulationHistoryService historyService;

    public WadirService(
            ServiceRepository serviceRepository,
            DependencyRepository dependencyRepository,
            WorkflowRepository workflowRepository,
            WorkflowServiceRepository workflowServiceRepository,
            SimulationHistoryService historyService) {

        this.httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .build();

        this.serviceRepository = serviceRepository;
        this.dependencyRepository = dependencyRepository;
        this.workflowRepository = workflowRepository;
        this.workflowServiceRepository = workflowServiceRepository;
        this.historyService = historyService;
    }

    @Transactional
    public String simulate(SimulationRequest request) {

        String result = sendRequest("/api/v1/simulate", request);

        historyService.saveSimulation(request, result);

        return result;
    }

    @Transactional(readOnly = true)
    public String recoveryPlan(SimulationRequest request) {
        return sendRequest("/api/v1/recovery-plan", request);
    }

    private String sendRequest(
            String endpoint,
            SimulationRequest request) {

        try {
            String jsonBody = buildJson(request);

            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(PYTHON_URL + endpoint))
                    .version(HttpClient.Version.HTTP_1_1)
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(
                            jsonBody,
                            StandardCharsets.UTF_8))
                    .build();

            System.out.println("========== WADIR REQUEST ==========");
            System.out.println("Endpoint: " + endpoint);
            System.out.println("JSON content: " + jsonBody);
            System.out.println("===================================");

            HttpResponse<String> response = httpClient.send(
                    httpRequest,
                    HttpResponse.BodyHandlers.ofString());

            System.out.println("========== PYTHON RESPONSE ==========");
            System.out.println("Status: " + response.statusCode());
            System.out.println("Body: " + response.body());
            System.out.println("=====================================");

            if (response.statusCode() < 200 ||
                    response.statusCode() >= 300) {

                throw new IllegalStateException(
                        "Python API returned HTTP "
                                + response.statusCode()
                                + ": " + response.body());
            }

            return response.body();

        } catch (IOException exception) {
            throw new IllegalStateException(
                    "Could not connect to Python WADIR API",
                    exception);

        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();

            throw new IllegalStateException(
                    "Python API request was interrupted",
                    exception);
        }
    }

    private String buildJson(SimulationRequest request) {

        List<ServiceEntity> services =
                serviceRepository.findAll();

        List<DependencyEntity> dependencies =
                dependencyRepository.findAll();

        List<WorkflowEntity> workflows =
                workflowRepository.findAll().stream()
                        .filter(workflow ->
                                workflow.getStatus() == WorkflowStatus.READY)
                        .toList();

        if (services.isEmpty()) {
            throw new IllegalStateException(
                    "No services registered in the database");
        }

        if (workflows.isEmpty()) {
            throw new IllegalStateException(
                    "No finalized workflows found. Finalize at least one workflow.");
        }

        StringBuilder json = new StringBuilder();

        json.append("{");

        // Failed services
        json.append("\"failures\":[");
        json.append(
                request.failures().stream()
                        .map(this::quote)
                        .collect(Collectors.joining(","))
        );
        json.append("],");

        // Services
        json.append("\"services\":[");

        for (int i = 0; i < services.size(); i++) {

            ServiceEntity service = services.get(i);

            if (i > 0) {
                json.append(",");
            }

            json.append("{")
                    .append("\"id\":").append(quote(service.getServiceId())).append(",")
                    .append("\"name\":").append(quote(service.getName())).append(",")
                    .append("\"criticality\":").append(service.getCriticality()).append(",")
                    .append("\"recovery_minutes\":").append(service.getRecoveryMinutes())
                    .append("}");
        }

        json.append("],");

        // Dependencies
        json.append("\"dependencies\":[");

        for (int i = 0; i < dependencies.size(); i++) {

            DependencyEntity dependency = dependencies.get(i);

            if (i > 0) {
                json.append(",");
            }

            json.append("{")
                    .append("\"provider\":")
                    .append(quote(dependency.getProvider().getServiceId()))
                    .append(",")

                    .append("\"dependent\":")
                    .append(quote(dependency.getDependent().getServiceId()))
                    .append(",")

                    .append("\"kind\":")
                    .append(quote(dependency.getType().name()))
                    .append(",")

                    .append("\"weight\":")
                    .append(dependency.getWeight())
                    .append(",")

                    .append("\"group\":")
                    .append(dependency.getDependencyGroup() == null
                            ? "null"
                            : quote(dependency.getDependencyGroup()))

                    .append("}");
        }

        json.append("],");

        // Workflows
        json.append("\"workflows\":[");

        for (int i = 0; i < workflows.size(); i++) {

            WorkflowEntity workflow = workflows.get(i);

            if (i > 0) {
                json.append(",");
            }

            List<WorkflowServiceEntity> mappings =
                    workflowServiceRepository.findByWorkflow_WorkflowId(
                            workflow.getWorkflowId());

            Map<String, Double> serviceWeights =
                    mappings.stream().collect(
                            Collectors.toMap(
                                    mapping ->
                                            mapping.getService().getServiceId(),
                                    WorkflowServiceEntity::getWeight
                            )
                    );

            json.append("{")
                    .append("\"id\":").append(quote(workflow.getWorkflowId())).append(",")
                    .append("\"name\":").append(quote(workflow.getName())).append(",")
                    .append("\"priority\":").append(workflow.getPriority()).append(",")
                    .append("\"service_weights\":{");

            int weightIndex = 0;

            for (Map.Entry<String, Double> entry :
                    serviceWeights.entrySet()) {

                if (weightIndex > 0) {
                    json.append(",");
                }

                json.append(quote(entry.getKey()))
                        .append(":")
                        .append(entry.getValue());

                weightIndex++;
            }

            json.append("}}");
        }

        json.append("]");

        json.append("}");

        return json.toString();
    }

    private String quote(String value) {

        if (value == null) {
            return "null";
        }

        return "\"" + value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t")
                + "\"";
    }
}
