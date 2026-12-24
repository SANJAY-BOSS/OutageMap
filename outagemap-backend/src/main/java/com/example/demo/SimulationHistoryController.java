
package com.example.demo;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/simulation-history")
public class SimulationHistoryController {

    private final SimulationHistoryRepository historyRepository;

    public SimulationHistoryController(
            SimulationHistoryRepository historyRepository) {
        this.historyRepository = historyRepository;
    }

    @GetMapping
    public ResponseEntity<List<SimulationHistoryEntity>> getAllHistory() {

        return ResponseEntity.ok(
                historyRepository.findAllByOrderByCreatedAtDesc()
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<SimulationHistoryEntity> getHistoryById(
            @PathVariable Long id) {

        return historyRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
