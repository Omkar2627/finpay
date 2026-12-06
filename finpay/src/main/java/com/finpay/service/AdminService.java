package com.finpay.service;

import com.finpay.dto.request.AdminActionRequest;
import com.finpay.dto.response.*;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface AdminService {

    // Dashboard Management

    AdminDashboardResponse getDashboard();


    // User Management

    Page<AdminUserResponse> getAllUsers(
            Pageable pageable
    );

    AdminUserResponse blockUser(
            Long userId,
            AdminActionRequest request
    );

    AdminUserResponse unblockUser(
            Long userId,
            AdminActionRequest request
    );


    // Merchant Management

    Page<AdminMerchantResponse> getAllMerchants(
            Pageable pageable
    );

    AdminMerchantResponse approveMerchant(
            Long merchantId,
            AdminActionRequest request
    );

    AdminMerchantResponse rejectMerchant(
            Long merchantId,
            AdminActionRequest request
    );

    AdminMerchantResponse suspendMerchant(
            Long merchantId,
            AdminActionRequest request
    );

    AdminMerchantResponse reactivateMerchant(
            Long merchantId,
            AdminActionRequest request
    );


    // Wallet Management

    Page<AdminWalletResponse> getAllWallets(
            Pageable pageable
    );

    AdminWalletResponse freezeWallet(
            Long walletId,
            AdminActionRequest request
    );

    AdminWalletResponse unfreezeWallet(
            Long walletId,
            AdminActionRequest request
    );


    // Transaction Monitoring

    Page<AdminTransactionResponse> getAllTransactions(
            Pageable pageable
    );


    // Payment Monitoring

    Page<AdminPaymentResponse> getAllPayments(
            Pageable pageable
    );


    // Refund Monitoring

    Page<AdminRefundResponse> getAllRefunds(
            Pageable pageable
    );


    // Admin Audit Logs

    Page<AdminAuditLogResponse> getAllAuditLogs(
            Pageable pageable
    );
}
