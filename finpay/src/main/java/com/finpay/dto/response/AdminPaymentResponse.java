package com.finpay.dto.response;


import com.finpay.entity.PaymentStatus;

import lombok.Getter;
import lombok.AllArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class AdminPaymentResponse {

    private Long id;
    private String paymentReference;

    private String customerWalletNumber;
    private String merchantNumber;
    private String businessName;

    private BigDecimal amount;
    private PaymentStatus status;

    private String description;

    private LocalDateTime createdAt;
}