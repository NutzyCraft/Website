package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.service.FileUploadService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@RestController
@RequestMapping("/api/upload")
public class FileUploadController {

    private static final long MAX_FILE_SIZE_BYTES = 10L * 1024 * 1024;
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg",
            "image/jpg",
            "image/png",
            "image/gif",
            "image/webp",
            "application/pdf",
            "application/vnd.ms-powerpoint",
            "application/vnd.openxmlformats-officedocument.presentationml.presentation"
    );

    @Autowired
    private FileUploadService fileUploadService;

    @PostMapping
    public ResponseEntity<String> uploadFile(@RequestParam("file") MultipartFile file) {
        Optional<ResponseEntity<String>> validationError = validateFile(file);
        if (validationError.isPresent()) {
            return validationError.get();
        }
        try {
            String url = fileUploadService.uploadFile(file);
            return ResponseEntity.ok(url);
        } catch (IOException e) {
            return ResponseEntity.status(500).body("Upload failed");
        }
    }

    @PostMapping("/private")
    public ResponseEntity<String> uploadPrivateFile(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "folder", defaultValue = "kyc") String folder) {
        String safeFolder = sanitizeFolder(folder);
        if (!com.nutzycraft.backend.security.CurrentUser.isAdmin()
                && !"kyc".equals(safeFolder)
                && !safeFolder.startsWith("kyc/")) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN)
                    .body("Direct uploads to this folder are not permitted");
        }
        if (safeFolder.startsWith("bank-transfer-proofs")) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN)
                    .body("Bank transfer proofs must be uploaded via the payment or admin finance endpoints");
        }
        Optional<ResponseEntity<String>> validationError = validateFile(file);
        if (validationError.isPresent()) {
            return validationError.get();
        }
        try {
            Map<String, Object> result = fileUploadService.uploadPrivateFile(file, safeFolder);
            return ResponseEntity.ok((String) result.get("key"));
        } catch (IOException e) {
            return ResponseEntity.status(500).body("Upload failed");
        }
    }

    private Optional<ResponseEntity<String>> validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            return Optional.of(ResponseEntity.badRequest().body("File must not be empty"));
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            return Optional.of(ResponseEntity.badRequest().body("File size exceeds 10MB limit"));
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase())) {
            return Optional.of(ResponseEntity.badRequest()
                    .body("Unsupported file type. Allowed: JPEG, PNG, GIF, WEBP, PDF, PPT/PPTX"));
        }
        return Optional.empty();
    }

    private String sanitizeFolder(String folder) {
        if (folder == null || folder.isBlank()) {
            return "kyc";
        }
        String cleaned = folder.trim().replaceAll("[^a-zA-Z0-9/_-]", "");
        cleaned = cleaned.replaceAll("/+", "/").replaceAll("^/+|/+$", "");
        return cleaned.isEmpty() ? "kyc" : cleaned;
    }
}
