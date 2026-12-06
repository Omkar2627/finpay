package com.finpay.dto.response;


import com.finpay.entity.TransactionStatus;
import com.finpay.entity.TransactionType;

import lombok.Getter;
import lombok.AllArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class AdminTransactionResponse {

    private Long id;
    private String transactionReference;
    private String walletNumber;

    private TransactionType transactionType;
    private TransactionStatus status;

    private BigDecimal amount;
    private String description;

    private LocalDateTime createdAt;
}