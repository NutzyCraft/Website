package com.nutzycraft.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Data;
import java.util.List;

@Entity
@Data
@Table(name = "freelancers")
@com.fasterxml.jackson.annotation.JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Freelancer {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne
    @JoinColumn(name = "user_id", referencedColumnName = "id")
    private User user;

    private String title;

    @Column(columnDefinition = "TEXT")
    private String bio;

    private Double hourlyRate;

    @Column(columnDefinition = "TEXT")
    private String profileImage;

    @Column(columnDefinition = "TEXT")
    private String bannerImage;

    @ElementCollection(fetch = FetchType.EAGER)
    private List<String> skills;

    private String languages;

    private String workStyle;

    private Double rating = 0.0;

    // ─── Subcontractor Bank Account Details ───────────────────────────────────
    // These fields are stored securely and only visible to admins when
    // processing manual bank transfer payouts. Never exposed to clients.

    /** The freelancer's local bank name (e.g., "Commercial Bank of Ceylon") */
    @JsonIgnore
    private String bankName;

    /** Branch code or SWIFT/BIC for the bank branch */
    @JsonIgnore
    private String bankBranchCode;

    /** Full legal account holder name as registered with the bank */
    @JsonIgnore
    private String bankAccountName;

    /** Bank account number for direct bank transfer */
    @JsonIgnore
    private String bankAccountNumber;

    // ─── Identity Verification (KYC) Details ──────────────────────────────────
    // Profiles only go public and freelancers can only submit proposals once
    // kycStatus is APPROVED by an admin.

    public static final String KYC_NOT_SUBMITTED = "NOT_SUBMITTED";
    public static final String KYC_PENDING = "PENDING";
    public static final String KYC_APPROVED = "APPROVED";
    public static final String KYC_REJECTED = "REJECTED";

    @JsonIgnore
    @Column(name = "kyc_status", length = 32)
    private String kycStatus = KYC_NOT_SUBMITTED;

    @JsonIgnore
    @Column(name = "kyc_document_type", length = 100)
    private String kycDocumentType;

    @JsonIgnore
    @Column(name = "kyc_document_number", length = 100)
    private String kycDocumentNumber;

    @JsonIgnore
    @Column(name = "kyc_document_key", columnDefinition = "TEXT")
    private String kycDocumentKey;

    @JsonIgnore
    @Column(name = "kyc_submitted_at")
    private java.time.LocalDateTime kycSubmittedAt;

    @JsonIgnore
    @Column(name = "kyc_reviewed_at")
    private java.time.LocalDateTime kycReviewedAt;

    @JsonIgnore
    @Column(name = "kyc_rejection_reason", columnDefinition = "TEXT")
    private String kycRejectionReason;

    @JsonIgnore
    @Column(name = "kyc_banner_dismissed")
    private Boolean kycBannerDismissed = false;

    public boolean isKycBannerDismissed() {
        return Boolean.TRUE.equals(kycBannerDismissed);
    }

    public String getEffectiveKycStatus() {
        if (kycStatus == null || kycStatus.isBlank()) {
            return KYC_NOT_SUBMITTED;
        }
        return kycStatus.trim().toUpperCase();
    }

    public boolean isKycApproved() {
        return KYC_APPROVED.equals(getEffectiveKycStatus());
    }
}
