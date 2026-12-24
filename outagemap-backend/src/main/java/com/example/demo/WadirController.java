
package com.example.demo;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/wadir")
public class WadirController {

    private final WadirService wadirService;

    public WadirController(WadirService wadirService) {
        this.wadirService = wadirService;
    }

    @PostMapping(
            value = "/simulate",
            produces = MediaType.APPLICATION_JSON_VALUE
    )
    public ResponseEntity<String> simulate(
            @RequestBody SimulationRequest request) {

        return ResponseEntity.ok(
                wadirService.simulate(request)
        );
    }

    @PostMapping(
            value = "/recovery-plan",
            produces = MediaType.APPLICATION_JSON_VALUE
    )
    public ResponseEntity<String> recoveryPlan(
            @RequestBody SimulationRequest request) {

        return ResponseEntity.ok(
                wadirService.recoveryPlan(request)
        );
    }
}
