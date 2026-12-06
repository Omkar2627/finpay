package com.finpay.dto.response;


import com.finpay.entity.WalletStatus;

import lombok.Getter;
import lombok.AllArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class AdminWalletResponse {
    
    private Long id;
    private String walletNumber;

    private Long userId;
    private String userName;

    private BigDecimal balance;
    private String currency;
    private WalletStatus status;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}