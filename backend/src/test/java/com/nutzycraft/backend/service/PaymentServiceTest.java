package com.nutzycraft.backend.service;

import com.nutzycraft.backend.dto.PaymentDTOs.JobPaymentSummaryDTO;
import com.nutzycraft.backend.dto.PaymentDTOs.ProofUrlDTO;
import com.nutzycraft.backend.dto.PaymentDTOs.TransactionDTO;
import com.nutzycraft.backend.entity.Freelancer;
import com.nutzycraft.backend.entity.Job;
import com.nutzycraft.backend.entity.Milestone;
import com.nutzycraft.backend.entity.SystemSetting;
import com.nutzycraft.backend.entity.Transaction;
import com.nutzycraft.backend.entity.User;
import com.nutzycraft.backend.repository.FreelancerRepository;
import com.nutzycraft.backend.repository.JobRepository;
import com.nutzycraft.backend.repository.MilestoneRepository;
import com.nutzycraft.backend.repository.SystemSettingRepository;
import com.nutzycraft.backend.repository.TransactionRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    private static final byte[] PDF_BYTES = "%PDF-1.7\n%bank-slip".getBytes(StandardCharsets.US_ASCII);

    @Mock private JobRepository jobRepository;
    @Mock private MilestoneRepository milestoneRepository;
    @Mock private TransactionRepository transactionRepository;
    @Mock private SystemSettingRepository systemSettingRepository;
    @Mock private FreelancerRepository freelancerRepository;
    @Mock private FileUploadService fileUploadService;
    @Mock private NotificationService notificationService;

    private final BankSlipValidator bankSlipValidator = new BankSlipValidator();

    private PaymentService createService() {
        PaymentService service = new PaymentService();
        ReflectionTestUtils.setField(service, "jobRepository", jobRepository);
        ReflectionTestUtils.setField(service, "milestoneRepository", milestoneRepository);
        ReflectionTestUtils.setField(service, "transactionRepository", transactionRepository);
        ReflectionTestUtils.setField(service, "systemSettingRepository", systemSettingRepository);
        ReflectionTestUtils.setField(service, "freelancerRepository", freelancerRepository);
        ReflectionTestUtils.setField(service, "fileUploadService", fileUploadService);
        ReflectionTestUtils.setField(service, "bankSlipValidator", bankSlipValidator);
        ReflectionTestUtils.setField(service, "notificationService", notificationService);
        return service;
    }

    private MockMultipartFile validPdf(String name) {
        return new MockMultipartFile("proof", name, "application/pdf", PDF_BYTES);
    }

    private User user(Long id, String email, String name) {
        User u = new User();
        u.setId(id);
        u.setEmail(email);
        u.setFullName(name);
        return u;
    }

    private Freelancer freelancer(Long id, User user, boolean withBankDetails) {
        Freelancer fl = new Freelancer();
        fl.setId(id);
        fl.setUser(user);
        if (withBankDetails) {
            fl.setBankName("HNB");
            fl.setBankBranchCode("001");
            fl.setBankAccountName(user.getFullName());
            fl.setBankAccountNumber("1234567890");
        }
        return fl;
    }

    @Test
    void submitInboundBankTransfer_milestoneUsesServerAmountAndNotifiesAdmin() {
        PaymentService service = createService();
        User client = user(1L, "client@test.com", "Alice");
        User flUser = user(2L, "fl@test.com", "Bob");
        Freelancer fl = freelancer(20L, flUser, true);

        Job job = new Job();
        job.setId(100L);
        job.setTitle("Logo Design");
        job.setClient(client);
        job.setFreelancer(flUser);

        Milestone m = new Milestone();
        m.setId(5L);
        m.setJob(job);
        m.setTitle("Concepts");
        m.setAmount(15000.0);
        m.setStatus("PENDING");

        when(milestoneRepository.findById(5L)).thenReturn(Optional.of(m));
        when(transactionRepository.existsByMilestoneIdAndTypeAndStatusIn(eq(5L), eq(Transaction.TransactionType.INBOUND_BANK_TRANSFER), anyList()))
                .thenReturn(false);
        when(freelancerRepository.findByUser_Id(2L)).thenReturn(Optional.of(fl));
        when(fileUploadService.uploadPrivateBytes(any(), eq("bank-transfer-proofs/inbound/job-100"), eq("slip.pdf"), eq("application/pdf")))
                .thenReturn("bank-transfer-proofs/inbound/job-100/uuid-slip.pdf");
        when(fileUploadService.generatePresignedGetUrl(anyString(), eq("application/pdf"), eq(true)))
                .thenReturn("https://signed.example/slip");
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> {
            Transaction t = inv.getArgument(0);
            t.setId(99L);
            return t;
        });

        TransactionDTO dto = service.submitInboundBankTransfer(validPdf("slip.pdf"), 5L, null, null, "REF-123", "client@test.com", false);

        assertEquals(99L, dto.getId());
        assertEquals(15000.0, dto.getAmount());
        assertEquals("PENDING", dto.getStatus());
        assertEquals("REF-123", dto.getReferenceNumber());
        assertTrue(dto.isHasProof());
        assertEquals("https://signed.example/slip", dto.getProofUrl());
        verify(notificationService).notifyAdmin(eq("Bank Transfer Proof Submitted"), anyString(), eq("INFO"), eq("/admin/finance"),
                eq("bank-transfer-submitted-admin"), anyMap());
    }

    @Test
    void submitInboundBankTransfer_attachesProofToExistingCompleteJobRow() {
        PaymentService service = createService();
        User client = user(1L, "client@test.com", "Alice");
        Job job = new Job();
        job.setId(100L);
        job.setTitle("Website");
        job.setBudget(25000.0);
        job.setClient(client);

        Transaction existing = new Transaction();
        existing.setId(77L);
        existing.setJobId(100L);
        existing.setDescription("Project Payment: Website");
        existing.setAmount(25000.0);
        existing.setType(Transaction.TransactionType.INBOUND_BANK_TRANSFER);
        existing.setStatus(Transaction.TransactionStatus.PENDING);
        existing.setProofKey(null);

        when(jobRepository.findById(100L)).thenReturn(Optional.of(job));
        when(transactionRepository.findFirstByJobIdAndMilestoneIdIsNullAndTypeAndStatusOrderByDateDesc(
                100L, Transaction.TransactionType.INBOUND_BANK_TRANSFER, Transaction.TransactionStatus.PENDING))
                .thenReturn(Optional.of(existing));
        when(transactionRepository.findByIdForUpdate(77L)).thenReturn(Optional.of(existing));
        when(fileUploadService.uploadPrivateBytes(any(), anyString(), anyString(), anyString()))
                .thenReturn("bank-transfer-proofs/inbound/job-100/new.pdf");
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

        TransactionDTO dto = service.submitInboundBankTransfer(validPdf("slip.pdf"), null, 100L, null, "UTR99", "client@test.com", false);

        assertEquals(77L, dto.getId());
        assertTrue(dto.isHasProof());
        assertEquals("UTR99", dto.getReferenceNumber());
        verify(transactionRepository, times(1)).save(existing);
    }

    @Test
    void submitInboundBankTransfer_cleansUpS3IfSaveFails() {
        PaymentService service = createService();
        User client = user(1L, "client@test.com", "Alice");
        Job job = new Job();
        job.setId(100L);
        job.setBudget(5000.0);
        job.setClient(client);

        when(jobRepository.findById(100L)).thenReturn(Optional.of(job));
        when(transactionRepository.findFirstByJobIdAndMilestoneIdIsNullAndTypeAndStatusOrderByDateDesc(any(), any(), any()))
                .thenReturn(Optional.empty());
        when(fileUploadService.uploadPrivateBytes(any(), anyString(), anyString(), anyString()))
                .thenReturn("bank-transfer-proofs/inbound/job-100/orphan.pdf");
        when(transactionRepository.save(any(Transaction.class))).thenThrow(new RuntimeException("DB down"));

        assertThrows(RuntimeException.class,
                () -> service.submitInboundBankTransfer(validPdf("slip.pdf"), null, 100L, null, null, "client@test.com", false));
        verify(fileUploadService).deletePrivateFile("bank-transfer-proofs/inbound/job-100/orphan.pdf");
    }

    @Test
    void submitInboundBankTransfer_rejectsNonOwner() {
        PaymentService service = createService();
        User client = user(1L, "owner@test.com", "Owner");
        Job job = new Job();
        job.setId(100L);
        job.setBudget(5000.0);
        job.setClient(client);

        when(jobRepository.findById(100L)).thenReturn(Optional.of(job));
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.submitInboundBankTransfer(validPdf("slip.pdf"), null, 100L, null, null, "attacker@test.com", false));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
        verify(fileUploadService, never()).uploadPrivateBytes(any(), any(), any(), any());
    }

    @Test
    void completeJob_createsPendingInboundBankTransferWithJobIdWithoutQueueingPayout() {
        PaymentService service = createService();
        User client = user(1L, "client@test.com", "Alice");
        User freelancerUser = user(2L, "fl@test.com", "Bob");
        Freelancer fl = freelancer(20L, freelancerUser, true);

        Job job = new Job();
        job.setId(100L);
        job.setTitle("Logo Design");
        job.setStatus("IN_PROGRESS");
        job.setBudget(15000.0);
        job.setClient(client);
        job.setFreelancer(freelancerUser);

        when(jobRepository.findById(100L)).thenReturn(Optional.of(job));
        when(milestoneRepository.findByJobId(100L)).thenReturn(List.of());
        when(transactionRepository.existsByJobIdAndMilestoneIdIsNullAndTypeAndStatusIn(eq(100L), any(), anyList()))
                .thenReturn(false);
        when(freelancerRepository.findByUser_Id(2L)).thenReturn(Optional.of(fl));
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

        service.completeJob(100L);

        ArgumentCaptor<Transaction> captor = ArgumentCaptor.forClass(Transaction.class);
        verify(transactionRepository, times(1)).save(captor.capture());
        Transaction saved = captor.getValue();
        assertEquals(Transaction.TransactionType.INBOUND_BANK_TRANSFER, saved.getType());
        assertEquals(Transaction.TransactionStatus.PENDING, saved.getStatus());
        assertEquals(15000.0, saved.getAmount());
        assertEquals(100L, saved.getJobId());
        assertEquals(20L, saved.getFreelancerId());
        assertEquals(4, job.getCurrentStep());
        assertEquals("COMPLETED", job.getStatus());
    }

    @Test
    void confirmInboundBankTransfer_requiresProofAndQueuesNetPayoutWithNotifications() {
        PaymentService service = createService();
        User client = user(1L, "client@test.com", "Alice");
        User flUser = user(2L, "fl@test.com", "Bob");
        Freelancer fl = freelancer(20L, flUser, true);

        Transaction noProof = new Transaction();
        noProof.setId(49L);
        noProof.setType(Transaction.TransactionType.INBOUND_BANK_TRANSFER);
        noProof.setStatus(Transaction.TransactionStatus.PENDING);
        noProof.setProofKey(null);
        when(transactionRepository.findByIdForUpdate(49L)).thenReturn(Optional.of(noProof));
        assertThrows(IllegalArgumentException.class, () -> service.confirmInboundBankTransfer(49L, "admin@test.com"));

        Transaction inbound = new Transaction();
        inbound.setId(50L);
        inbound.setJobId(100L);
        inbound.setDescription("Project Payment: Logo Design");
        inbound.setRelatedUser(client);
        inbound.setAmount(10000.0);
        inbound.setType(Transaction.TransactionType.INBOUND_BANK_TRANSFER);
        inbound.setStatus(Transaction.TransactionStatus.PENDING);
        inbound.setProofKey("bank-transfer-proofs/inbound/job-100/slip.pdf");
        inbound.setFreelancerId(20L);

        SystemSetting fee = new SystemSetting();
        fee.setKey("platform_fee");
        fee.setValue("10");

        when(transactionRepository.findByIdForUpdate(50L)).thenReturn(Optional.of(inbound));
        when(freelancerRepository.findById(20L)).thenReturn(Optional.of(fl));
        when(freelancerRepository.findByUser_Id(2L)).thenReturn(Optional.of(fl));
        when(systemSettingRepository.findById("platform_fee")).thenReturn(Optional.of(fee));
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

        Transaction result = service.confirmInboundBankTransfer(50L, "admin@test.com");
        assertEquals(Transaction.TransactionStatus.RECEIVED, result.getStatus());
        assertEquals("admin@test.com", result.getReviewedByEmail());
        assertNotNull(result.getReviewedAt());

        ArgumentCaptor<Transaction> captor = ArgumentCaptor.forClass(Transaction.class);
        verify(transactionRepository, times(2)).save(captor.capture());
        Transaction payout = captor.getAllValues().get(1);
        assertEquals(Transaction.TransactionType.OUTBOUND_MANUAL, payout.getType());
        assertEquals(Transaction.TransactionStatus.PENDING, payout.getStatus());
        assertEquals(9000.0, payout.getAmount(), 0.001);
        assertEquals(100L, payout.getJobId());
        assertEquals(20L, payout.getFreelancerId());

        verify(notificationService).notifyUser(eq(client), eq("Payment Approved"), anyString(), eq("SUCCESS"),
                eq("/client/track-job?jobId=100"), eq("bank-transfer-approved-client"), anyMap());
        verify(notificationService).notifyUser(eq(flUser), eq("Client Payment Received"), anyString(), eq("SUCCESS"),
                eq("/freelancer/earnings"), eq("bank-transfer-approved-freelancer"), anyMap());
    }

    @Test
    void rejectInboundBankTransfer_setsRejectedWithoutQueueingPayout() {
        PaymentService service = createService();
        User client = user(1L, "client@test.com", "Alice");

        Transaction inbound = new Transaction();
        inbound.setId(60L);
        inbound.setJobId(100L);
        inbound.setDescription("Project Payment: App");
        inbound.setRelatedUser(client);
        inbound.setType(Transaction.TransactionType.INBOUND_BANK_TRANSFER);
        inbound.setStatus(Transaction.TransactionStatus.PENDING);
        inbound.setProofKey("bank-transfer-proofs/inbound/job-100/slip.pdf");

        when(transactionRepository.findByIdForUpdate(60L)).thenReturn(Optional.of(inbound));
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

        Transaction rejected = service.rejectInboundBankTransfer(60L, "Amount mismatch", "admin@test.com");

        assertEquals(Transaction.TransactionStatus.REJECTED, rejected.getStatus());
        assertEquals("Amount mismatch", rejected.getRejectionReason());
        assertEquals("admin@test.com", rejected.getReviewedByEmail());
        verify(transactionRepository, times(1)).save(inbound);
        verify(notificationService).notifyUser(eq(client), eq("Payment Proof Rejected"), anyString(), eq("WARNING"),
                eq("/client/track-job?jobId=100"), eq("bank-transfer-rejected-client"), anyMap());
    }

    @Test
    void requestPayout_enforcesTypeOwnerAndBankDetailsAndNotifiesAdmin() {
        PaymentService service = createService();
        User client = user(1L, "client@test.com", "Alice");
        User flUser = user(2L, "fl@test.com", "Bob");

        // Rejects INBOUND_BANK_TRANSFER
        Transaction inbound = new Transaction();
        inbound.setId(70L);
        inbound.setType(Transaction.TransactionType.INBOUND_BANK_TRANSFER);
        inbound.setStatus(Transaction.TransactionStatus.PENDING);
        inbound.setRelatedUser(client);
        when(transactionRepository.findByIdForUpdate(70L)).thenReturn(Optional.of(inbound));
        assertThrows(ResponseStatusException.class, () -> service.requestPayout(70L, "client@test.com"));

        // Rejects non-owner
        Transaction payout = new Transaction();
        payout.setId(71L);
        payout.setType(Transaction.TransactionType.OUTBOUND_MANUAL);
        payout.setStatus(Transaction.TransactionStatus.PENDING);
        payout.setRelatedUser(flUser);
        payout.setFreelancerId(20L);
        payout.setAmount(9000.0);
        payout.setDescription("Payout");
        when(transactionRepository.findByIdForUpdate(71L)).thenReturn(Optional.of(payout));
        ResponseStatusException forbidden = assertThrows(ResponseStatusException.class,
                () -> service.requestPayout(71L, "other@test.com"));
        assertEquals(HttpStatus.FORBIDDEN, forbidden.getStatusCode());

        // Rejects missing bank details
        when(freelancerRepository.findById(20L)).thenReturn(Optional.of(freelancer(20L, flUser, false)));
        ResponseStatusException missingBank = assertThrows(ResponseStatusException.class,
                () -> service.requestPayout(71L, "fl@test.com"));
        assertEquals(HttpStatus.BAD_REQUEST, missingBank.getStatusCode());

        // Succeeds with bank details
        when(freelancerRepository.findById(20L)).thenReturn(Optional.of(freelancer(20L, flUser, true)));
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));
        TransactionDTO updated = service.requestPayout(71L, "fl@test.com");

        assertEquals("PROCESSING", updated.getStatus());
        assertNotNull(updated.getRequestedAt());
        verify(notificationService).notifyAdmin(eq("Freelancer Payout Requested"), anyString(), eq("INFO"),
                eq("/admin/finance"), eq("payout-requested-admin"), anyMap());
    }

    @Test
    void settlePayout_requiresProofWorksForPendingAndProcessingAndNotifiesFreelancer() {
        PaymentService service = createService();
        User flUser = user(2L, "fl@test.com", "Bob");

        // Missing proof fails immediately
        assertThrows(IllegalArgumentException.class, () -> service.settlePayout(80L, null, "REF", "admin@test.com"));

        Transaction payout = new Transaction();
        payout.setId(80L);
        payout.setType(Transaction.TransactionType.OUTBOUND_MANUAL);
        payout.setStatus(Transaction.TransactionStatus.PENDING);
        payout.setRelatedUser(flUser);
        payout.setAmount(9000.0);
        payout.setDescription("Payout: Logo");

        when(transactionRepository.findByIdForUpdate(80L)).thenReturn(Optional.of(payout));
        when(fileUploadService.uploadPrivateBytes(any(), eq("bank-transfer-proofs/payout/tx-80"), eq("transfer.pdf"), eq("application/pdf")))
                .thenReturn("bank-transfer-proofs/payout/tx-80/uuid-transfer.pdf");
        when(fileUploadService.generatePresignedGetUrl(anyString(), eq("application/pdf"), eq(true)))
                .thenReturn("https://signed.example/payout");
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

        TransactionDTO settled = service.settlePayout(80L, validPdf("transfer.pdf"), "OUT-123", "admin@test.com");

        assertEquals("SETTLED", settled.getStatus());
        assertEquals("OUT-123", settled.getReferenceNumber());
        assertTrue(settled.isHasProof());
        assertEquals("https://signed.example/payout", settled.getProofUrl());
        assertEquals("admin@test.com", payout.getSettledByEmail());
        assertNotNull(settled.getSettledAt());
        verify(notificationService).notifyUser(eq(flUser), eq("Payout Transferred"), anyString(), eq("SUCCESS"),
                eq("/freelancer/earnings"), eq("payout-settled-freelancer"), anyMap());
    }

    @Test
    void uploadPayoutProof_replacesPreviousS3Key() {
        PaymentService service = createService();
        Transaction payout = new Transaction();
        payout.setId(81L);
        payout.setType(Transaction.TransactionType.OUTBOUND_MANUAL);
        payout.setStatus(Transaction.TransactionStatus.SETTLED);
        payout.setProofKey("bank-transfer-proofs/payout/tx-81/old.pdf");

        when(transactionRepository.findByIdForUpdate(81L)).thenReturn(Optional.of(payout));
        when(fileUploadService.uploadPrivateBytes(any(), eq("bank-transfer-proofs/payout/tx-81"), eq("new.pdf"), eq("application/pdf")))
                .thenReturn("bank-transfer-proofs/payout/tx-81/new.pdf");
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

        service.uploadPayoutProof(81L, validPdf("new.pdf"), "OUT-456");

        assertEquals("bank-transfer-proofs/payout/tx-81/new.pdf", payout.getProofKey());
        assertEquals("OUT-456", payout.getReferenceNumber());
        verify(fileUploadService).deletePrivateFile("bank-transfer-proofs/payout/tx-81/old.pdf");
    }

    @Test
    void getTransactionProofUrl_enforcesStrictOwnerAndAdminIsolation() {
        PaymentService service = createService();
        User client = user(1L, "client@test.com", "Alice");
        User flUser = user(2L, "fl@test.com", "Bob");

        Transaction inbound = new Transaction();
        inbound.setId(90L);
        inbound.setType(Transaction.TransactionType.INBOUND_BANK_TRANSFER);
        inbound.setRelatedUser(client);
        inbound.setProofKey("bank-transfer-proofs/inbound/job-1/slip.pdf");
        inbound.setProofContentType("application/pdf");

        Transaction payout = new Transaction();
        payout.setId(91L);
        payout.setType(Transaction.TransactionType.OUTBOUND_MANUAL);
        payout.setRelatedUser(flUser);
        payout.setProofKey("bank-transfer-proofs/payout/tx-91/slip.pdf");
        payout.setProofContentType("application/pdf");

        when(transactionRepository.findById(90L)).thenReturn(Optional.of(inbound));
        when(transactionRepository.findById(91L)).thenReturn(Optional.of(payout));
        when(fileUploadService.generatePresignedGetUrl(anyString(), eq("application/pdf"), eq(true)))
                .thenReturn("https://signed.example/doc");

        assertThrows(ResponseStatusException.class, () -> service.getTransactionProofUrl(90L, "fl@test.com", false));
        assertThrows(ResponseStatusException.class, () -> service.getTransactionProofUrl(91L, "client@test.com", false));

        ProofUrlDTO flProof = service.getTransactionProofUrl(91L, "fl@test.com", false);
        assertEquals("https://signed.example/doc", flProof.getDownloadUrl());

        ProofUrlDTO adminProof = service.getTransactionProofUrl(90L, "admin@test.com", true);
        assertEquals("https://signed.example/doc", adminProof.getDownloadUrl());
    }

    @Test
    void getJobPaymentSummary_redactsProofsByCallerRole() {
        PaymentService service = createService();
        User client = user(1L, "client@test.com", "Alice");
        User flUser = user(2L, "fl@test.com", "Bob");

        Job job = new Job();
        job.setId(100L);
        job.setTitle("App");
        job.setBudget(10000.0);
        job.setStatus("IN_PROGRESS");
        job.setClient(client);
        job.setFreelancer(flUser);

        Milestone m = new Milestone();
        m.setId(5L);
        m.setJob(job);
        m.setTitle("Phase 1");
        m.setAmount(10000.0);
        m.setStatus("PAID");

        Transaction inbound = new Transaction();
        inbound.setId(1L);
        inbound.setJobId(100L);
        inbound.setMilestoneId(5L);
        inbound.setType(Transaction.TransactionType.INBOUND_BANK_TRANSFER);
        inbound.setStatus(Transaction.TransactionStatus.RECEIVED);
        inbound.setProofKey("in.pdf");
        inbound.setProofContentType("application/pdf");

        Transaction payout = new Transaction();
        payout.setId(2L);
        payout.setJobId(100L);
        payout.setMilestoneId(5L);
        payout.setType(Transaction.TransactionType.OUTBOUND_MANUAL);
        payout.setStatus(Transaction.TransactionStatus.SETTLED);
        payout.setAmount(9000.0);
        payout.setProofKey("out.pdf");
        payout.setProofContentType("application/pdf");

        when(jobRepository.findById(100L)).thenReturn(Optional.of(job));
        when(milestoneRepository.findByJobId(100L)).thenReturn(List.of(m));
        when(transactionRepository.findByJobIdOrderByDateDesc(100L)).thenReturn(List.of(inbound, payout));
        when(transactionRepository.findByMilestoneIdOrderByDateDesc(5L)).thenReturn(List.of(inbound, payout));
        when(fileUploadService.generatePresignedGetUrl(eq("in.pdf"), anyString(), eq(true))).thenReturn("https://in");
        when(fileUploadService.generatePresignedGetUrl(eq("out.pdf"), anyString(), eq(true))).thenReturn("https://out");

        JobPaymentSummaryDTO clientView = service.getJobPaymentSummary(100L, "client@test.com", false);
        assertEquals("https://in", clientView.getMilestones().get(0).getProofUrl());
        assertNull(clientView.getMilestones().get(0).getPayoutAmount());
        assertNull(clientView.getMilestones().get(0).getPayoutProofUrl());

        JobPaymentSummaryDTO flView = service.getJobPaymentSummary(100L, "fl@test.com", false);
        assertNull(flView.getMilestones().get(0).getProofUrl());
        assertEquals(9000.0, flView.getMilestones().get(0).getPayoutAmount());
        assertEquals("https://out", flView.getMilestones().get(0).getPayoutProofUrl());
    }
}
