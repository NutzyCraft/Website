package com.nutzycraft.backend.service;

import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Validates uploaded bank transfer proof slips using strict size limits and
 * magic-byte content inspection so spoofed/executable/HTML/SVG files cannot
 * masquerade as images or PDFs.
 */
@Component
public class BankSlipValidator {

    public static final long MAX_FILE_SIZE_BYTES = 10L * 1024 * 1024; // 10 MB

    private static final Set<String> ALLOWED_DECLARED_TYPES = Set.of(
            "image/jpeg",
            "image/jpg",
            "image/png",
            "image/webp",
            "application/pdf",
            "application/octet-stream"
    );

    private static final Map<String, Set<String>> ALLOWED_EXTENSIONS_BY_MIME = Map.of(
            "image/jpeg", Set.of("jpg", "jpeg"),
            "image/png", Set.of("png"),
            "image/webp", Set.of("webp"),
            "application/pdf", Set.of("pdf")
    );

    private static final Map<String, String> DEFAULT_EXTENSION_BY_MIME = Map.of(
            "image/jpeg", ".jpg",
            "image/png", ".png",
            "image/webp", ".webp",
            "application/pdf", ".pdf"
    );

    public ValidatedSlip validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("A bank transfer proof file (JPEG, PNG, WEBP, or PDF) is required");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new IllegalArgumentException("Proof file size exceeds the 10MB limit");
        }

        String declaredType = file.getContentType() != null
                ? file.getContentType().trim().toLowerCase(Locale.ROOT)
                : "";
        // Strip optional charset parameters like "; charset=utf-8"
        int semi = declaredType.indexOf(';');
        if (semi >= 0) {
            declaredType = declaredType.substring(0, semi).trim();
        }
        if (!declaredType.isEmpty() && !ALLOWED_DECLARED_TYPES.contains(declaredType)) {
            throw new IllegalArgumentException("Unsupported proof file type. Allowed: JPEG, PNG, WEBP, or PDF");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new IllegalArgumentException("Failed to read uploaded proof file");
        }
        if (bytes.length == 0) {
            throw new IllegalArgumentException("Proof file must not be empty");
        }
        if (bytes.length > MAX_FILE_SIZE_BYTES) {
            throw new IllegalArgumentException("Proof file size exceeds the 10MB limit");
        }

        String detectedMime = detectMimeFromMagicBytes(bytes);
        if (detectedMime == null) {
            throw new IllegalArgumentException("Invalid proof file content. Only real JPEG, PNG, WEBP, or PDF files are accepted");
        }

        // Reject mismatched non-generic Content-Type headers
        if (!declaredType.isEmpty() && !"application/octet-stream".equals(declaredType)) {
            String normalizedDeclared = "image/jpg".equals(declaredType) ? "image/jpeg" : declaredType;
            if (!normalizedDeclared.equals(detectedMime)) {
                throw new IllegalArgumentException("Proof file content does not match its declared file type");
            }
        }

        String safeFilename = buildSafeFilename(file.getOriginalFilename(), detectedMime);
        return new ValidatedSlip(bytes, detectedMime, safeFilename);
    }

    private String detectMimeFromMagicBytes(byte[] bytes) {
        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47
                && bytes[4] == 0x0D
                && bytes[5] == 0x0A
                && bytes[6] == 0x1A
                && bytes[7] == 0x0A) {
            return "image/png";
        }
        if (bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            return "image/webp";
        }
        if (bytes.length >= 5
                && bytes[0] == '%' && bytes[1] == 'P' && bytes[2] == 'D' && bytes[3] == 'F' && bytes[4] == '-') {
            return "application/pdf";
        }
        return null;
    }

    private String buildSafeFilename(String originalFilename, String detectedMime) {
        String base = "slip";
        String ext = DEFAULT_EXTENSION_BY_MIME.getOrDefault(detectedMime, "");

        if (originalFilename != null && !originalFilename.isBlank()) {
            String stripped = originalFilename.replace('\\', '/');
            int lastSlash = stripped.lastIndexOf('/');
            if (lastSlash >= 0) {
                stripped = stripped.substring(lastSlash + 1);
            }
            int lastDot = stripped.lastIndexOf('.');
            String rawBase = lastDot > 0 ? stripped.substring(0, lastDot) : stripped;
            String rawExt = lastDot >= 0 && lastDot < stripped.length() - 1
                    ? stripped.substring(lastDot + 1).toLowerCase(Locale.ROOT)
                    : "";

            // Reject unexpected/dangerous extensions when explicitly provided
            if (!rawExt.isEmpty() && !ALLOWED_EXTENSIONS_BY_MIME.getOrDefault(detectedMime, Set.of()).contains(rawExt)) {
                throw new IllegalArgumentException("Proof file extension does not match its detected content type");
            }

            String sanitizedBase = rawBase.replaceAll("[^a-zA-Z0-9_-]", "_").replaceAll("_+", "_");
            if (sanitizedBase.length() > 60) {
                sanitizedBase = sanitizedBase.substring(0, 60);
            }
            if (!sanitizedBase.isBlank()) {
                base = sanitizedBase;
            }
            if (!rawExt.isEmpty()) {
                ext = "." + rawExt;
            }
        }

        return base + ext;
    }

    public record ValidatedSlip(byte[] bytes, String contentType, String sanitizedFilename) {
    }
}
