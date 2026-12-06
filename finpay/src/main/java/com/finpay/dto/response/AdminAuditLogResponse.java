package com.finpay.dto.response;


import com.finpay.entity.AdminActionType;

import lombok.Getter;
import lombok.AllArgsConstructor;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class AdminAuditLogResponse {

    private Long id;

    private Long adminUserId;
    private String adminName;

    private AdminActionType actionType;

    private String targetType;
    private Long targetId;

    private String previousStatus;
    private String newStatus;

    private String reason;

    private LocalDateTime createdAt;
}
