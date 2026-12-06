package com.finpay.controller;

import com.finpay.dto.request.AdminActionRequest;
import com.finpay.dto.response.*;
import com.finpay.service.AdminService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;


import org.springframework.data.domain.Pageable;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name = "bearerAuth")
public class AdminController {

    private final AdminService adminService;

    // ==========================================
    // DASHBOARD MANAGEMENT
    // ==========================================

    @GetMapping("/dashboard")
    public ResponseEntity<AdminDashboardResponse> getDashboard() {

        return ResponseEntity.ok(
                adminService.getDashboard()
        );
    }


    // ==========================================
    // USER MANAGEMENT
    // ==========================================

    @GetMapping("/users")
    public ResponseEntity<Page<AdminUserResponse>> getAllUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        return ResponseEntity.ok(
                adminService.getAllUsers(
                        createPageable(page, size)
                )
        );
    }


    @PatchMapping("/users/{userId}/block")
    public ResponseEntity<AdminUserResponse> blockUser(
            @PathVariable Long userId,
            @Valid @RequestBody AdminActionRequest request) {

        return ResponseEntity.ok(
                adminService.blockUser(userId, request)
        );
    }


    @PatchMapping("/users/{userId}/unblock")
    public ResponseEntity<AdminUserResponse> unblockUser(
            @PathVariable Long userId,
            @Valid @RequestBody AdminActionRequest request) {

        return ResponseEntity.ok(
                adminService.unblockUser(userId, request)
        );
    }


    // ==========================================
    // MERCHANT MANAGEMENT
    // ==========================================

    @GetMapping("/merchants")
    public ResponseEntity<Page<AdminMerchantResponse>> getAllMerchants(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        return ResponseEntity.ok(
                adminService.getAllMerchants(
                        createPageable(page, size)
                )
        );
    }


    @PatchMapping("/merchants/{merchantId}/approve")
    public ResponseEntity<AdminMerchantResponse> approveMerchant(
            @PathVariable Long merchantId,
            @Valid @RequestBody AdminActionRequest request) {

        return ResponseEntity.ok(
                adminService.approveMerchant(merchantId, request)
        );
    }


    @PatchMapping("/merchants/{merchantId}/reject")
    public ResponseEntity<AdminMerchantResponse> rejectMerchant(
            @PathVariable Long merchantId,
            @Valid @RequestBody AdminActionRequest request) {

        return ResponseEntity.ok(
                adminService.rejectMerchant(merchantId, request)
        );
    }


    @PatchMapping("/merchants/{merchantId}/suspend")
    public ResponseEntity<AdminMerchantResponse> suspendMerchant(
            @PathVariable Long merchantId,
            @Valid @RequestBody AdminActionRequest request) {

        return ResponseEntity.ok(
                adminService.suspendMerchant(merchantId, request)
        );
    }


    @PatchMapping("/merchants/{merchantId}/reactivate")
    public ResponseEntity<AdminMerchantResponse> reactivateMerchant(
            @PathVariable Long merchantId,
            @Valid @RequestBody AdminActionRequest request) {

        return ResponseEntity.ok(
                adminService.reactivateMerchant(merchantId, request)
        );
    }


    // ==========================================
    // WALLET MANAGEMENT
    // ==========================================

    @GetMapping("/wallets")
    public ResponseEntity<Page<AdminWalletResponse>> getAllWallets(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        return ResponseEntity.ok(
                adminService.getAllWallets(
                        createPageable(page, size)
                )
        );
    }


    @PatchMapping("/wallets/{walletId}/freeze")
    public ResponseEntity<AdminWalletResponse> freezeWallet(
            @PathVariable Long walletId,
            @Valid @RequestBody AdminActionRequest request) {

        return ResponseEntity.ok(
                adminService.freezeWallet(walletId, request)
        );
    }


    @PatchMapping("/wallets/{walletId}/unfreeze")
    public ResponseEntity<AdminWalletResponse> unfreezeWallet(
            @PathVariable Long walletId,
            @Valid @RequestBody AdminActionRequest request) {

        return ResponseEntity.ok(
                adminService.unfreezeWallet(walletId, request)
        );
    }


    // ==========================================
    // TRANSACTION MONITORING
    // ==========================================

    @GetMapping("/transactions")
    public ResponseEntity<Page<AdminTransactionResponse>> getAllTransactions(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        return ResponseEntity.ok(
                adminService.getAllTransactions(
                        createPageable(page, size)
                )
        );
    }


    // ==========================================
    // PAYMENT MONITORING
    // ==========================================

    @GetMapping("/payments")
    public ResponseEntity<Page<AdminPaymentResponse>> getAllPayments(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        return ResponseEntity.ok(
                adminService.getAllPayments(
                        createPageable(page, size)
                )
        );
    }


    // ==========================================
    // REFUND MONITORING
    // ==========================================

    @GetMapping("/refunds")
    public ResponseEntity<Page<AdminRefundResponse>> getAllRefunds(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        return ResponseEntity.ok(
                adminService.getAllRefunds(
                        createPageable(page, size)
                )
        );
    }


    // ==========================================
    // ADMIN AUDIT LOGS
    // ==========================================

    @GetMapping("/audit-logs")
    public ResponseEntity<Page<AdminAuditLogResponse>> getAllAuditLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        return ResponseEntity.ok(
                adminService.getAllAuditLogs(
                        createPageable(page, size)
                )
        );
    }


    // ==========================================
    // PAGINATION VALIDATION
    // ==========================================

    private Pageable createPageable(int page, int size) {

        if (page < 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Page number cannot be negative"
            );
        }

        if (size < 1 || size > 100) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Page size must be between 1 and 100"
            );
        }

        return PageRequest.of(page, size);
    }
}