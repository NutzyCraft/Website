package com.nutzycraft.backend.service;

import com.nutzycraft.backend.entity.Freelancer;
import com.nutzycraft.backend.entity.Job;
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
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    @Mock private JobRepository jobRepository;
    @Mock private MilestoneRepository milestoneRepository;
    @Mock private TransactionRepository transactionRepository;
    @Mock private SystemSettingRepository systemSettingRepository;
    @Mock private FreelancerRepository freelancerRepository;

    private PaymentService createService() {
        PaymentService service = new PaymentService();
        ReflectionTestUtils.setField(service, "jobRepository", jobRepository);
        ReflectionTestUtils.setField(service, "milestoneRepository", milestoneRepository);
        ReflectionTestUtils.setField(service, "transactionRepository", transactionRepository);
        ReflectionTestUtils.setField(service, "systemSettingRepository", systemSettingRepository);
        ReflectionTestUtils.setField(service, "freelancerRepository", freelancerRepository);
        return service;
    }

    @Test
    void completeJob_createsPendingInboundBankTransferWithoutQueueingPayout() {
        PaymentService service = createService();

        User client = new User();
        client.setId(1L);
        User freelancerUser = new User();
        freelancerUser.setId(2L);
        Freelancer fl = new Freelancer();
        fl.setId(20L);
        fl.setUser(freelancerUser);

        Job job = new Job();
        job.setId(100L);
        job.setTitle("Logo Design");
        job.setStatus("IN_PROGRESS");
        job.setBudget(15000.0);
        job.setClient(client);
        job.setFreelancer(freelancerUser);

        when(jobRepository.findById(100L)).thenReturn(Optional.of(job));
        when(milestoneRepository.findByJobId(100L)).thenReturn(List.of());
        when(freelancerRepository.findByUser_Id(2L)).thenReturn(Optional.of(fl));
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

        service.completeJob(100L);

        ArgumentCaptor<Transaction> captor = ArgumentCaptor.forClass(Transaction.class);
        verify(transactionRepository, times(1)).save(captor.capture());
        Transaction saved = captor.getValue();
        assertEquals(Transaction.TransactionType.INBOUND_BANK_TRANSFER, saved.getType());
        assertEquals(Transaction.TransactionStatus.PENDING, saved.getStatus());
        assertEquals(15000.0, saved.getAmount());
        assertEquals(20L, saved.getFreelancerId());
        assertEquals("COMPLETED", job.getStatus());
    }

    @Test
    void confirmInboundBankTransfer_marksReceivedAndQueuesOutboundPayoutWithFee() {
        PaymentService service = createService();

        User freelancerUser = new User();
        freelancerUser.setId(2L);
        Freelancer fl = new Freelancer();
        fl.setId(20L);
        fl.setUser(freelancerUser);

        Transaction inbound = new Transaction();
        inbound.setId(50L);
        inbound.setDescription("Project Completion: Logo Design");
        inbound.setAmount(10000.0);
        inbound.setType(Transaction.TransactionType.INBOUND_BANK_TRANSFER);
        inbound.setStatus(Transaction.TransactionStatus.PENDING);
        inbound.setFreelancerId(20L);

        SystemSetting fee = new SystemSetting();
        fee.setKey("platform_fee");
        fee.setValue("10");

        when(transactionRepository.findById(50L)).thenReturn(Optional.of(inbound));
        when(freelancerRepository.findById(20L)).thenReturn(Optional.of(fl));
        when(freelancerRepository.findByUser_Id(2L)).thenReturn(Optional.of(fl));
        when(systemSettingRepository.findById("platform_fee")).thenReturn(Optional.of(fee));
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

        Transaction result = service.confirmInboundBankTransfer(50L);
        assertEquals(Transaction.TransactionStatus.RECEIVED, result.getStatus());

        ArgumentCaptor<Transaction> captor = ArgumentCaptor.forClass(Transaction.class);
        verify(transactionRepository, times(2)).save(captor.capture());
        Transaction payout = captor.getAllValues().get(1);
        assertEquals(Transaction.TransactionType.OUTBOUND_MANUAL, payout.getType());
        assertEquals(Transaction.TransactionStatus.PENDING, payout.getStatus());
        assertEquals(9000.0, payout.getAmount(), 0.001);
        assertEquals(20L, payout.getFreelancerId());
    }

    @Test
    void confirmInboundBankTransfer_rejectsAlreadyConfirmedAndNonBankTransfer() {
        PaymentService service = createService();

        Transaction alreadyReceived = new Transaction();
        alreadyReceived.setId(51L);
        alreadyReceived.setType(Transaction.TransactionType.INBOUND_BANK_TRANSFER);
        alreadyReceived.setStatus(Transaction.TransactionStatus.RECEIVED);
        when(transactionRepository.findById(51L)).thenReturn(Optional.of(alreadyReceived));
        assertThrows(IllegalArgumentException.class, () -> service.confirmInboundBankTransfer(51L));

        Transaction outbound = new Transaction();
        outbound.setId(52L);
        outbound.setType(Transaction.TransactionType.OUTBOUND_MANUAL);
        outbound.setStatus(Transaction.TransactionStatus.PENDING);
        when(transactionRepository.findById(52L)).thenReturn(Optional.of(outbound));
        assertThrows(IllegalArgumentException.class, () -> service.confirmInboundBankTransfer(52L));
    }
}
