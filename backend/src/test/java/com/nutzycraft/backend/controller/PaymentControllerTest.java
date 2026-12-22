package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.dto.PaymentDTOs.PlatformBankDetailsDTO;
import com.nutzycraft.backend.dto.PaymentDTOs.ProofUrlDTO;
import com.nutzycraft.backend.dto.PaymentDTOs.TransactionDTO;
import com.nutzycraft.backend.service.FileUploadService;
import com.nutzycraft.backend.service.PaymentService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentControllerTest {

    @Mock private PaymentService paymentService;
    @Mock private FileUploadService fileUploadService;

    private void authAs(String email) {
        Jwt jwt = Jwt.withTokenValue("token")
                .header("alg", "none")
                .claim("email", email)
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(300))
                .build();
        SecurityContextHolder.getContext().setAuthentication(new JwtAuthenticationToken(jwt));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void paymentController_delegatesBankDetailsAndSubmit() {
        PaymentController controller = new PaymentController();
        ReflectionTestUtils.setField(controller, "paymentService", paymentService);
        authAs("client@test.com");

        PlatformBankDetailsDTO details = new PlatformBankDetailsDTO("HNB", "Colombo", "NutzyCraft", "001122", "Use job ID", "LKR");
        when(paymentService.getPlatformBankDetails()).thenReturn(details);
        assertEquals("HNB", controller.getPlatformBankDetails().getBody().getBankName());

        MockMultipartFile file = new MockMultipartFile("proof", "slip.pdf", "application/pdf", "%PDF-1.4".getBytes(StandardCharsets.US_ASCII));
        TransactionDTO dto = new TransactionDTO();
        dto.setId(5L);
        when(paymentService.submitInboundBankTransfer(file, 2L, null, null, "REF-1", "client@test.com", false)).thenReturn(dto);
        assertEquals(5L, controller.submitBankTransfer(file, 2L, null, null, "REF-1").getBody().getId());
    }

    @Test
    void transactionController_returnsDtoAndProofUrl() {
        TransactionController controller = new TransactionController();
        ReflectionTestUtils.setField(controller, "paymentService", paymentService);
        authAs("fl@test.com");

        TransactionDTO tx = new TransactionDTO();
        tx.setId(12L);
        when(paymentService.getMyTransactions("fl@test.com")).thenReturn(List.of(tx));
        assertEquals(1, controller.getMyTransactions().size());

        ProofUrlDTO proof = new ProofUrlDTO(12L, "https://signed/url", 15);
        when(paymentService.getTransactionProofUrl(12L, "fl@test.com", false)).thenReturn(proof);
        assertEquals("https://signed/url", controller.getTransactionProof(12L).getBody().getDownloadUrl());
    }

    @Test
    void fileUploadController_blocksBankTransferProofsAndNonKycFolders() {
        FileUploadController controller = new FileUploadController();
        ReflectionTestUtils.setField(controller, "fileUploadService", fileUploadService);
        authAs("client@test.com");

        MockMultipartFile file = new MockMultipartFile("file", "slip.pdf", "application/pdf", "%PDF-1.4".getBytes(StandardCharsets.US_ASCII));
        ResponseEntity<String> resp = controller.uploadPrivateFile(file, "bank-transfer-proofs");
        assertEquals(HttpStatus.FORBIDDEN, resp.getStatusCode());

        ResponseEntity<String> other = controller.uploadPrivateFile(file, "random");
        assertEquals(HttpStatus.FORBIDDEN, other.getStatusCode());
        verifyNoInteractions(fileUploadService);
    }
}
