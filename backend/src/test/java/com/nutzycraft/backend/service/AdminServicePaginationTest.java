package com.nutzycraft.backend.service;

import com.nutzycraft.backend.repository.DisputeRepository;
import com.nutzycraft.backend.repository.JobRepository;
import com.nutzycraft.backend.repository.SupportMessageRepository;
import com.nutzycraft.backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminServicePaginationTest {

    @Mock private UserRepository userRepository;
    @Mock private JobRepository jobRepository;
    @Mock private DisputeRepository disputeRepository;
    @Mock private SupportMessageRepository supportMessageRepository;
    @Mock private PaymentService paymentService;

    private AdminService createService() {
        AdminService service = new AdminService();
        ReflectionTestUtils.setField(service, "userRepository", userRepository);
        ReflectionTestUtils.setField(service, "jobRepository", jobRepository);
        ReflectionTestUtils.setField(service, "disputeRepository", disputeRepository);
        ReflectionTestUtils.setField(service, "supportMessageRepository", supportMessageRepository);
        ReflectionTestUtils.setField(service, "paymentService", paymentService);
        return service;
    }

    @Test
    void paginatedQueries_passBoundedPageable() {
        AdminService service = createService();
        when(userRepository.findAll(any(Pageable.class))).thenReturn(Page.empty());
        when(jobRepository.findAll(any(Pageable.class))).thenReturn(Page.empty());
        when(disputeRepository.findAll(any(Pageable.class))).thenReturn(Page.empty());
        when(supportMessageRepository.findAll(any(Pageable.class))).thenReturn(Page.empty());

        service.getAllUsers(0, 50);
        service.getAllJobs(1, 25);
        service.getAllDisputes(0, 500);
        service.getAllSupportMessages(-1, 0);

        ArgumentCaptor<Pageable> userCap = ArgumentCaptor.forClass(Pageable.class);
        verify(userRepository).findAll(userCap.capture());
        assertEquals(0, userCap.getValue().getPageNumber());
        assertEquals(50, userCap.getValue().getPageSize());

        ArgumentCaptor<Pageable> jobCap = ArgumentCaptor.forClass(Pageable.class);
        verify(jobRepository).findAll(jobCap.capture());
        assertEquals(1, jobCap.getValue().getPageNumber());
        assertEquals(25, jobCap.getValue().getPageSize());

        ArgumentCaptor<Pageable> disputeCap = ArgumentCaptor.forClass(Pageable.class);
        verify(disputeRepository).findAll(disputeCap.capture());
        assertEquals(200, disputeCap.getValue().getPageSize());

        ArgumentCaptor<Pageable> supportCap = ArgumentCaptor.forClass(Pageable.class);
        verify(supportMessageRepository).findAll(supportCap.capture());
        assertEquals(0, supportCap.getValue().getPageNumber());
        assertEquals(1, supportCap.getValue().getPageSize());
    }

    @Test
    void confirmInboundPayment_delegatesToPaymentService() {
        AdminService service = createService();
        service.confirmInboundPayment(42L);
        verify(paymentService, times(1)).confirmInboundBankTransfer(42L);
    }
}
