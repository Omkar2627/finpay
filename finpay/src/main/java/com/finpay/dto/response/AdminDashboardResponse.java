package com.finpay.dto.response;


import lombok.Getter;
import lombok.AllArgsConstructor;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class AdminDashboardResponse {

    private long totalUsers;
    private long activeUsers;
    private long blockedUsers;

    private long totalMerchants;
    private long activeMerchants;
    private long pendingMerchants;
    private long suspendedMerchants;

    private long totalWallets;
    private long activeWallets;
    private long blockedWallets;

    private long totalTransactions;
    private long totalPayments;
    private long totalRefunds;

    private BigDecimal totalPaymentAmount;
    private BigDecimal totalRefundAmount;
}