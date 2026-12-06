package com.finpay.repository;


import com.finpay.entity.Merchant;
import com.finpay.entity.MerchantPayment;
import com.finpay.entity.MerchantStatus;
import com.finpay.entity.PaymentStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Optional;

public interface MerchantPaymentRepository
        extends JpaRepository<MerchantPayment, Long> {

    @Query("""
            SELECT p
            FROM MerchantPayment p
            WHERE p.customerWallet.id = :customerWalletId
            AND p.idempotencyKey = :idempotencyKey
            """)
    Optional<MerchantPayment> findByCustomerWalletAndIdempotencyKey(
            @Param("customerWalletId") Long customerWalletId,
            @Param("idempotencyKey") String idempotencyKey
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT p
            FROM MerchantPayment p
            WHERE p.paymentReference = :paymentReference
            """)
    Optional<MerchantPayment> findByPaymentReferenceForUpdate(
            @Param("paymentReference") String paymentReference
    );

    long countByStatus(MerchantStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT m FROM Merchant m WHERE m.id = :merchantId")
    Optional<Merchant> findByIdForUpdate(
            @Param("merchantId") Long merchantId
    );

    @Query("""
            SELECT COALESCE(SUM(p.amount), 0)
            FROM MerchantPayment p
            WHERE p.status = :status
            """)
    BigDecimal calculateTotalPaymentAmount(
            @Param("status") PaymentStatus status
    );
}
