package com.finpay.repository;


import com.finpay.entity.AdminAuditLog;
import com.finpay.entity.AdminActionType;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AdminAuditLogRepository
        extends JpaRepository<AdminAuditLog, Long> {

    Page<AdminAuditLog> findByAdminUser_Id(
            Long adminUserId,
            Pageable pageable
    );

    Page<AdminAuditLog> findByActionType(
            AdminActionType actionType,
            Pageable pageable
    );

    Page<AdminAuditLog> findByTargetTypeAndTargetId(
            String targetType,
            Long targetId,
            Pageable pageable
    );
}
