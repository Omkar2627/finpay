package com.finpay.dto.response;

import com.finpay.entity.RefundStatus;

import lombok.Getter;
import lombok.AllArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class AdminRefundResponse {

    private Long id;

    private String refundReference;
    private String paymentReference;

    private String merchantNumber;
    private String customerWalletNumber;

    private BigDecimal amount;
    private RefundStatus status;

    private String reason;

    private LocalDateTime createdAt;
}