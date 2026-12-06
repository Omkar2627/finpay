package com.finpay.dto.response;


import com.finpay.entity.MerchantStatus;
import com.finpay.entity.WalletStatus;

import lombok.Getter;
import lombok.AllArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class AdminMerchantResponse {

    private Long id;
    private String merchantNumber;
    private String businessName;
    private String businessType;
    private String contactEmail;
    private String contactMobile;

    private Long ownerId;
    private String ownerName;

    private MerchantStatus status;

    private BigDecimal walletBalance;
    private WalletStatus walletStatus;
    private String currency;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
