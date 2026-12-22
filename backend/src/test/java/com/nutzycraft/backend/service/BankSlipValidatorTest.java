package com.nutzycraft.backend.service;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.*;

class BankSlipValidatorTest {

    private final BankSlipValidator validator = new BankSlipValidator();

    private static final byte[] PNG_BYTES = new byte[]{
            (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D
    };
    private static final byte[] JPEG_BYTES = new byte[]{
            (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0x00, 0x10
    };
    private static final byte[] WEBP_BYTES = new byte[]{
            'R', 'I', 'F', 'F', 0x24, 0x00, 0x00, 0x00, 'W', 'E', 'B', 'P', 'V', 'P', '8', ' '
    };
    private static final byte[] PDF_BYTES = "%PDF-1.7\n%sample".getBytes(StandardCharsets.US_ASCII);

    @Test
    void acceptsValidJpegPngWebpAndPdf() {
        var png = validator.validate(new MockMultipartFile("proof", "receipt.png", "image/png", PNG_BYTES));
        assertEquals("image/png", png.contentType());
        assertEquals("receipt.png", png.sanitizedFilename());

        var jpg = validator.validate(new MockMultipartFile("proof", "../../slip 1.JPG", "image/jpeg", JPEG_BYTES));
        assertEquals("image/jpeg", jpg.contentType());
        assertEquals("slip_1.jpg", jpg.sanitizedFilename());

        var webp = validator.validate(new MockMultipartFile("proof", "transfer.webp", "image/webp", WEBP_BYTES));
        assertEquals("image/webp", webp.contentType());

        var pdf = validator.validate(new MockMultipartFile("proof", "bank-slip.pdf", "application/pdf", PDF_BYTES));
        assertEquals("application/pdf", pdf.contentType());
        assertEquals("bank-slip.pdf", pdf.sanitizedFilename());
    }

    @Test
    void rejectsEmptyAndOversizedFiles() {
        assertThrows(IllegalArgumentException.class, () -> validator.validate(null));
        assertThrows(IllegalArgumentException.class,
                () -> validator.validate(new MockMultipartFile("proof", "empty.png", "image/png", new byte[0])));

        byte[] tooBig = new byte[(int) BankSlipValidator.MAX_FILE_SIZE_BYTES + 1];
        tooBig[0] = (byte) 0xFF;
        tooBig[1] = (byte) 0xD8;
        tooBig[2] = (byte) 0xFF;
        assertThrows(IllegalArgumentException.class,
                () -> validator.validate(new MockMultipartFile("proof", "big.jpg", "image/jpeg", tooBig)));
    }

    @Test
    void rejectsSpoofedMimeAndDangerousExtensions() {
        byte[] html = "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8);
        assertThrows(IllegalArgumentException.class,
                () -> validator.validate(new MockMultipartFile("proof", "fake.png", "image/png", html)));

        byte[] svg = "<svg xmlns='http://www.w3.org/2000/svg'></svg>".getBytes(StandardCharsets.UTF_8);
        assertThrows(IllegalArgumentException.class,
                () -> validator.validate(new MockMultipartFile("proof", "evil.svg", "image/svg+xml", svg)));

        // PNG magic bytes claiming PDF MIME
        assertThrows(IllegalArgumentException.class,
                () -> validator.validate(new MockMultipartFile("proof", "mismatch.pdf", "application/pdf", PNG_BYTES)));

        // PNG magic bytes with .svg extension
        assertThrows(IllegalArgumentException.class,
                () -> validator.validate(new MockMultipartFile("proof", "sneaky.svg", "application/octet-stream", PNG_BYTES)));
    }
}
