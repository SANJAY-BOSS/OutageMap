
package com.example.demo;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SimulationHistoryService {

    private final SimulationHistoryRepository historyRepository;
    private final ObjectMapper objectMapper;

    public SimulationHistoryService(
            SimulationHistoryRepository historyRepository) {

        this.historyRepository = historyRepository;
        this.objectMapper = new ObjectMapper();
    }

    @Transactional
    public SimulationHistoryEntity saveSimulation(
            SimulationRequest request,
            String simulationResult) {

        try {
            JsonNode result = objectMapper.readTree(simulationResult);

            SimulationHistoryEntity history =
                    new SimulationHistoryEntity();

            history.setFailedServices(
                    String.join(",", request.failures())
            );

            JsonNode impact = result.get("business_impact");

            if (impact != null && impact.isNumber()) {
                history.setBusinessImpact(impact.asDouble());
            }

            JsonNode severity = result.get("severity");

            if (severity != null && !severity.isNull()) {
                history.setSeverity(severity.asText());
            }

            history.setSimulationResult(simulationResult);

            return historyRepository.save(history);

        } catch (Exception exception) {
            throw new IllegalStateException(
                    "Could not save simulation history",
                    exception
            );
        }
    }
}
