
package com.example.demo;

import java.util.List;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

public record SimulationRequest(

    @NotEmpty(message = "At least one failed service is required")
    List<@NotBlank String> failures

) {
}
