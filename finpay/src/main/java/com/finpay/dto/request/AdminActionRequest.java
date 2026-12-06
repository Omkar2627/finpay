package com.finpay.dto.request;


import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
public class AdminActionRequest {

    @NotBlank(message = "Reason is required")
    @Size(
            max = 500,
            message = "Reason cannot exceed 500 characters"
    )
    private String reason;
}
