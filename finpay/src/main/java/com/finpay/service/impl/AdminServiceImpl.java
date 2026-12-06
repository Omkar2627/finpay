package com.finpay.service.impl;

import com.finpay.dto.request.AdminActionRequest;
import com.finpay.dto.response.*;
import com.finpay.entity.*;
import com.finpay.exception.InvalidStatusTransitionException;
import com.finpay.exception.MerchantNotFoundException;
import com.finpay.exception.UserNotFoundException;
import com.finpay.exception.WalletNotFoundException;
import com.finpay.repository.*;
import com.finpay.service.AdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;


import java.time.LocalDateTime;


@Service
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminServiceImpl implements AdminService {

    private final UserRepository userRepository;
    private final MerchantRepository merchantRepository;
    private final WalletRepository walletRepository;
    private final MerchantWalletRepository merchantWalletRepository;
    private final TransactionRepository transactionRepository;
    private final MerchantPaymentRepository merchantPaymentRepository;
    private final RefundRepository refundRepository;
    private final AdminAuditLogRepository adminAuditLogRepository;


    // ==================================================
    // DASHBOARD MANAGEMENT
    // ==================================================

    @Override
    @Transactional(readOnly = true)
    public AdminDashboardResponse getDashboard() {

        return new AdminDashboardResponse(

                userRepository.count(),
                userRepository.countByStatus(UserStatus.ACTIVE),
                userRepository.countByStatus(UserStatus.BLOCKED),

                merchantRepository.count(),
                merchantRepository.countByStatus(MerchantStatus.ACTIVE),
                merchantRepository.countByStatus(MerchantStatus.PENDING),
                merchantRepository.countByStatus(MerchantStatus.SUSPENDED),

                walletRepository.count(),
                walletRepository.countByStatus(WalletStatus.ACTIVE),
                walletRepository.countByStatus(WalletStatus.BLOCKED),

                transactionRepository.count(),
                merchantPaymentRepository.count(),
                refundRepository.count(),

                merchantPaymentRepository.calculateTotalPaymentAmount(
                        PaymentStatus.SUCCESS
                ),

                refundRepository.calculateTotalRefundAmount(
                        RefundStatus.SUCCESS
                )
        );
    }

    // ==================================================
    // USER MANAGEMENT
    // ==================================================

    @Override
    @Transactional(readOnly = true)
    public Page<AdminUserResponse> getAllUsers(
            Pageable pageable) {

        return userRepository
                .findAll(validatePageable(pageable))
                .map(this::toAdminUserResponse);
    }

    @Override
    @Transactional
    public AdminUserResponse blockUser(
            Long userId,
            AdminActionRequest request) {

        User admin = getAuthenticatedAdmin();

        String reason = validateReason(request);

        User user = userRepository
                .findByIdForUpdate(userId)
                .orElseThrow(() ->
                        new UserNotFoundException(
                                "User not found"
                        )
                );

        validateManageableUser(admin, user);

        if (user.getStatus() != UserStatus.ACTIVE) {

            throw new InvalidStatusTransitionException(
                    "Only active users can be blocked"
            );
        }

        UserStatus previousStatus = user.getStatus();

        user.setStatus(UserStatus.BLOCKED);
        user.setUpdatedAt(LocalDateTime.now());

        User savedUser = userRepository.save(user);

        saveAuditLog(
                admin,
                AdminActionType.USER_BLOCKED,
                "USER",
                user.getId(),
                previousStatus.name(),
                UserStatus.BLOCKED.name(),
                reason
        );

        return toAdminUserResponse(savedUser);
    }

    @Override
    @Transactional
    public AdminUserResponse unblockUser(
            Long userId,
            AdminActionRequest request) {

        User admin = getAuthenticatedAdmin();

        String reason = validateReason(request);

        User user = userRepository
                .findByIdForUpdate(userId)
                .orElseThrow(() ->
                        new UserNotFoundException(
                                "User not found"
                        )
                );

        validateManageableUser(admin, user);

        if (user.getStatus() != UserStatus.BLOCKED) {

            throw new InvalidStatusTransitionException(
                    "Only blocked users can be unblocked"
            );
        }

        UserStatus previousStatus = user.getStatus();

        user.setStatus(UserStatus.ACTIVE);
        user.setUpdatedAt(LocalDateTime.now());

        User savedUser = userRepository.save(user);

        saveAuditLog(
                admin,
                AdminActionType.USER_UNBLOCKED,
                "USER",
                user.getId(),
                previousStatus.name(),
                UserStatus.ACTIVE.name(),
                reason
        );

        return toAdminUserResponse(savedUser);
    }
    // ==================================================
    // MERCHANT MANAGEMENT
    // ==================================================

    @Override
    @Transactional(readOnly = true)
    public Page<AdminMerchantResponse> getAllMerchants(
            Pageable pageable) {

        return merchantRepository
                .findAll(validatePageable(pageable))
                .map(merchant -> {

                    MerchantWallet merchantWallet =
                            merchantWalletRepository
                                    .findByMerchantId(merchant.getId())
                                    .orElse(null);

                    return toAdminMerchantResponse(
                            merchant,
                            merchantWallet
                    );
                });
    }


    @Override
    @Transactional
    public AdminMerchantResponse approveMerchant(
            Long merchantId,
            AdminActionRequest request) {

        return changeMerchantStatus(
                merchantId,
                MerchantStatus.PENDING,
                MerchantStatus.ACTIVE,
                WalletStatus.INACTIVE,
                WalletStatus.ACTIVE,
                AdminActionType.MERCHANT_APPROVED,
                request
        );
    }


    @Override
    @Transactional
    public AdminMerchantResponse rejectMerchant(
            Long merchantId,
            AdminActionRequest request) {

        return changeMerchantStatus(
                merchantId,
                MerchantStatus.PENDING,
                MerchantStatus.REJECTED,
                WalletStatus.INACTIVE,
                WalletStatus.INACTIVE,
                AdminActionType.MERCHANT_REJECTED,
                request
        );
    }


    @Override
    @Transactional
    public AdminMerchantResponse suspendMerchant(
            Long merchantId,
            AdminActionRequest request) {

        return changeMerchantStatus(
                merchantId,
                MerchantStatus.ACTIVE,
                MerchantStatus.SUSPENDED,
                WalletStatus.ACTIVE,
                WalletStatus.BLOCKED,
                AdminActionType.MERCHANT_SUSPENDED,
                request
        );
    }


    @Override
    @Transactional
    public AdminMerchantResponse reactivateMerchant(
            Long merchantId,
            AdminActionRequest request) {

        return changeMerchantStatus(
                merchantId,
                MerchantStatus.SUSPENDED,
                MerchantStatus.ACTIVE,
                WalletStatus.BLOCKED,
                WalletStatus.ACTIVE,
                AdminActionType.MERCHANT_REACTIVATED,
                request
        );
    }


    private AdminMerchantResponse changeMerchantStatus(
            Long merchantId,
            MerchantStatus expectedStatus,
            MerchantStatus newStatus,
            WalletStatus expectedWalletStatus,
            WalletStatus newWalletStatus,
            AdminActionType actionType,
            AdminActionRequest request) {

        User admin = getAuthenticatedAdmin();

        String reason = validateReason(request);

        // Lock merchant first.
        Merchant merchant = merchantRepository
                .findByIdForUpdate(merchantId)
                .orElseThrow(() ->
                        new MerchantNotFoundException(
                                "Merchant not found"
                        )
                );

        if (merchant.getStatus() != expectedStatus) {

            throw new InvalidStatusTransitionException(
                    "Cannot change merchant status from "
                            + merchant.getStatus()
                            + " to "
                            + newStatus
            );
        }

        // Lock merchant wallet after merchant.
        MerchantWallet merchantWallet =
                merchantWalletRepository
                        .findByMerchantIdForUpdate(merchantId)
                        .orElseThrow(() ->
                                new WalletNotFoundException(
                                        "Merchant wallet not found"
                                )
                        );

        if (merchantWallet.getStatus() != expectedWalletStatus) {

            throw new InvalidStatusTransitionException(
                    "Merchant wallet has an unexpected status: "
                            + merchantWallet.getStatus()
            );
        }

        MerchantStatus previousStatus = merchant.getStatus();

        LocalDateTime now = LocalDateTime.now();

        merchant.setStatus(newStatus);
        merchant.setUpdatedAt(now);

        merchantWallet.setStatus(newWalletStatus);
        merchantWallet.setUpdatedAt(now);

        merchantRepository.save(merchant);
        merchantWalletRepository.save(merchantWallet);

        saveAuditLog(
                admin,
                actionType,
                "MERCHANT",
                merchant.getId(),
                previousStatus.name(),
                newStatus.name(),
                reason
        );

        return toAdminMerchantResponse(
                merchant,
                merchantWallet
        );
    }
    // ==================================================
    // WALLET MANAGEMENT
    // ==================================================

    @Override
    @Transactional(readOnly = true)
    public Page<AdminWalletResponse> getAllWallets(
            Pageable pageable) {

        return walletRepository
                .findAll(validatePageable(pageable))
                .map(this::toAdminWalletResponse);
    }


    @Override
    @Transactional
    public AdminWalletResponse freezeWallet(
            Long walletId,
            AdminActionRequest request) {

        return changeWalletStatus(
                walletId,
                WalletStatus.ACTIVE,
                WalletStatus.BLOCKED,
                AdminActionType.WALLET_FROZEN,
                request
        );
    }


    @Override
    @Transactional
    public AdminWalletResponse unfreezeWallet(
            Long walletId,
            AdminActionRequest request) {

        return changeWalletStatus(
                walletId,
                WalletStatus.BLOCKED,
                WalletStatus.ACTIVE,
                AdminActionType.WALLET_UNFROZEN,
                request
        );
    }


    private AdminWalletResponse changeWalletStatus(
            Long walletId,
            WalletStatus expectedStatus,
            WalletStatus newStatus,
            AdminActionType actionType,
            AdminActionRequest request) {

        User admin = getAuthenticatedAdmin();

        String reason = validateReason(request);

        Wallet wallet = walletRepository
                .findByIdForUpdate(walletId)
                .orElseThrow(() ->
                        new WalletNotFoundException(
                                "Wallet not found"
                        )
                );

        if (wallet.getStatus() != expectedStatus) {

            throw new InvalidStatusTransitionException(
                    "Cannot change wallet status from "
                            + wallet.getStatus()
                            + " to "
                            + newStatus
            );
        }

        WalletStatus previousStatus = wallet.getStatus();

        wallet.setStatus(newStatus);
        wallet.setUpdatedAt(LocalDateTime.now());

        Wallet savedWallet = walletRepository.save(wallet);

        saveAuditLog(
                admin,
                actionType,
                "WALLET",
                wallet.getId(),
                previousStatus.name(),
                newStatus.name(),
                reason
        );

        return toAdminWalletResponse(savedWallet);
    }

// ==================================================
    // TRANSACTION MONITORING
    // ==================================================

    @Override
    @Transactional(readOnly = true)
    public Page<AdminTransactionResponse> getAllTransactions(
            Pageable pageable) {

        return transactionRepository
                .findAll(validatePageable(pageable))
                .map(this::toAdminTransactionResponse);
    }


    // ==================================================
    // PAYMENT MONITORING
    // ==================================================

    @Override
    @Transactional(readOnly = true)
    public Page<AdminPaymentResponse> getAllPayments(
            Pageable pageable) {

        return merchantPaymentRepository
                .findAll(validatePageable(pageable))
                .map(this::toAdminPaymentResponse);
    }

    // ==================================================
    // REFUND MONITORING
    // ==================================================

    @Override
    @Transactional(readOnly = true)
    public Page<AdminRefundResponse> getAllRefunds(
            Pageable pageable) {

        return refundRepository
                .findAll(validatePageable(pageable))
                .map(this::toAdminRefundResponse);
    }


    // ==================================================
    // ADMIN AUDIT LOGS
    // ==================================================

    @Override
    @Transactional(readOnly = true)
    public Page<AdminAuditLogResponse> getAllAuditLogs(
            Pageable pageable) {

        return adminAuditLogRepository
                .findAll(validatePageable(pageable))
                .map(this::toAdminAuditLogResponse);
    }


    private void saveAuditLog(
            User admin,
            AdminActionType actionType,
            String targetType,
            Long targetId,
            String previousStatus,
            String newStatus,
            String reason) {

        AdminAuditLog auditLog = new AdminAuditLog();

        auditLog.setAdminUser(admin);
        auditLog.setActionType(actionType);
        auditLog.setTargetType(targetType);
        auditLog.setTargetId(targetId);
        auditLog.setPreviousStatus(previousStatus);
        auditLog.setNewStatus(newStatus);
        auditLog.setReason(reason);
        auditLog.setCreatedAt(LocalDateTime.now());

        adminAuditLogRepository.save(auditLog);
    }

    // ==================================================
    // SECURITY AND VALIDATION
    // ==================================================

    private User getAuthenticatedAdmin() {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(
                authentication.getPrincipal())) {

            throw new AccessDeniedException(
                    "Admin authentication is required"
            );
        }

        User admin = userRepository
                .findByEmail(authentication.getName())
                .orElseThrow(() ->
                        new AccessDeniedException(
                                "Admin account not found"
                        )
                );

        if (admin.getRole() != UserRole.ROLE_ADMIN
                || admin.getStatus() != UserStatus.ACTIVE) {

            throw new AccessDeniedException(
                    "Admin access is required"
            );
        }

        return admin;
    }


    private void validateManageableUser(
            User admin,
            User targetUser) {

        if (admin.getId().equals(targetUser.getId())) {

            throw new InvalidStatusTransitionException(
                    "Admin cannot modify their own account status"
            );
        }

        if (targetUser.getRole() == UserRole.ROLE_ADMIN) {

            throw new InvalidStatusTransitionException(
                    "Admin accounts cannot be managed through this operation"
            );
        }
    }


    private String validateReason(
            AdminActionRequest request) {

        if (request == null
                || request.getReason() == null
                || request.getReason().isBlank()) {

            throw new IllegalArgumentException(
                    "Reason is required"
            );
        }

        String reason = request.getReason().trim();

        if (reason.length() > 500) {

            throw new IllegalArgumentException(
                    "Reason cannot exceed 500 characters"
            );
        }

        return reason;
    }


    private Pageable validatePageable(
            Pageable pageable) {

        if (pageable == null || pageable.isUnpaged()) {

            return PageRequest.of(
                    0,
                    20,
                    Sort.by(Sort.Direction.DESC, "id")
            );
        }

        int page = pageable.getPageNumber();
        int size = pageable.getPageSize();

        if (page < 0 || size < 1 || size > 100) {

            throw new IllegalArgumentException(
                    "Page size must be between 1 and 100"
            );
        }

        return PageRequest.of(
                page,
                size,
                Sort.by(Sort.Direction.DESC, "id")
        );
    }

// ==================================================
    // DTO MAPPING METHODS
    // ==================================================

    private AdminUserResponse toAdminUserResponse(
            User user) {

        return new AdminUserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getMobile(),
                user.getRole(),
                user.getStatus(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }


    private AdminMerchantResponse toAdminMerchantResponse(
            Merchant merchant,
            MerchantWallet merchantWallet) {

        return new AdminMerchantResponse(
                merchant.getId(),
                merchant.getMerchantNumber(),
                merchant.getBusinessName(),
                merchant.getBusinessType(),
                merchant.getContactEmail(),
                merchant.getContactMobile(),
                merchant.getOwner().getId(),
                merchant.getOwner().getName(),
                merchant.getStatus(),
                merchantWallet == null ? null : merchantWallet.getBalance(),
                merchantWallet == null ? null : merchantWallet.getStatus(),
                merchantWallet == null ? null : merchantWallet.getCurrency(),
                merchant.getCreatedAt(),
                merchant.getUpdatedAt()
        );
    }


    private AdminWalletResponse toAdminWalletResponse(
            Wallet wallet) {

        return new AdminWalletResponse(
                wallet.getId(),
                wallet.getWalletNumber(),
                wallet.getUser().getId(),
                wallet.getUser().getName(),
                wallet.getBalance(),
                wallet.getCurrency(),
                wallet.getStatus(),
                wallet.getCreatedAt(),
                wallet.getUpdatedAt()
        );
    }


    private AdminTransactionResponse toAdminTransactionResponse(
            Transaction transaction) {

        return new AdminTransactionResponse(
                transaction.getId(),
                transaction.getTransactionReference(),
                transaction.getWallet().getWalletNumber(),
                transaction.getTransactionType(),
                transaction.getStatus(),
                transaction.getAmount(),
                transaction.getDescription(),
                transaction.getCreatedAt()
        );
    }


    private AdminPaymentResponse toAdminPaymentResponse(
            MerchantPayment payment) {

        Merchant merchant =
                payment.getMerchantWallet().getMerchant();

        return new AdminPaymentResponse(
                payment.getId(),
                payment.getPaymentReference(),
                payment.getCustomerWallet().getWalletNumber(),
                merchant.getMerchantNumber(),
                merchant.getBusinessName(),
                payment.getAmount(),
                payment.getStatus(),
                payment.getDescription(),
                payment.getCreatedAt()
        );
    }


    private AdminRefundResponse toAdminRefundResponse(
            Refund refund) {

        MerchantPayment payment =
                refund.getMerchantPayment();

        Merchant merchant =
                payment.getMerchantWallet().getMerchant();

        return new AdminRefundResponse(
                refund.getId(),
                refund.getRefundReference(),
                payment.getPaymentReference(),
                merchant.getMerchantNumber(),
                payment.getCustomerWallet().getWalletNumber(),
                refund.getAmount(),
                refund.getStatus(),
                refund.getReason(),
                refund.getCreatedAt()
        );
    }


    private AdminAuditLogResponse toAdminAuditLogResponse(
            AdminAuditLog auditLog) {

        return new AdminAuditLogResponse(
                auditLog.getId(),
                auditLog.getAdminUser().getId(),
                auditLog.getAdminUser().getName(),
                auditLog.getActionType(),
                auditLog.getTargetType(),
                auditLog.getTargetId(),
                auditLog.getPreviousStatus(),
                auditLog.getNewStatus(),
                auditLog.getReason(),
                auditLog.getCreatedAt()
        );
    }
}

