package com.nutzycraft.backend.controller;

import com.nutzycraft.backend.entity.Job;
import com.nutzycraft.backend.entity.SharedFile;
import com.nutzycraft.backend.entity.User;
import com.nutzycraft.backend.repository.JobRepository;
import com.nutzycraft.backend.repository.SharedFileRepository;
import com.nutzycraft.backend.repository.UserRepository;
import com.nutzycraft.backend.service.FileUploadService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/shared-files")
public class SharedFileController {

    @Autowired
    private SharedFileRepository sharedFileRepository;

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private FileUploadService fileUploadService;

    private void requireJobParticipant(Job job) {
        if (com.nutzycraft.backend.security.CurrentUser.isAdmin()) {
            return;
        }
        String email = com.nutzycraft.backend.security.CurrentUser.email();
        boolean isClient = job.getClient() != null && job.getClient().getEmail().equalsIgnoreCase(email);
        boolean isFreelancer = job.getFreelancer() != null && job.getFreelancer().getEmail().equalsIgnoreCase(email);
        if (!isClient && !isFreelancer) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN, "You are not a participant on this job");
        }
    }

    /**
     * Get all shared files for a job
     */
    @GetMapping("/job/{jobId}")
    public ResponseEntity<List<Map<String, Object>>> getFilesByJob(@PathVariable @NonNull Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND, "Job not found"));
        requireJobParticipant(job);
        List<SharedFile> files = sharedFileRepository.findByJobId(jobId);
        List<Map<String, Object>> response = new ArrayList<>();

        for (SharedFile file : files) {
            Map<String, Object> fileData = new HashMap<>();
            fileData.put("id", file.getId());
            fileData.put("fileName", file.getFileName());
            String downloadUrl = (file.getPublicId() != null && !file.getPublicId().isBlank())
                    ? fileUploadService.generatePresignedGetUrl(file.getPublicId())
                    : file.getDownloadUrl();
            fileData.put("downloadUrl", downloadUrl);
            fileData.put("uploaderName", file.getUploaderName());
            fileData.put("size", file.getSize());
            fileData.put("uploadedAt", file.getUploadedAt().toString());
            response.add(fileData);
        }

        return ResponseEntity.ok(response);
    }

    /**
     * Upload a shared file (10MB max file size)
     */
    @PostMapping("/upload")
    public ResponseEntity<?> uploadFile(
            @RequestParam("jobId") @NonNull Long jobId,
            @RequestParam("file") MultipartFile file) {

        try {
            if (file == null || file.isEmpty()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "File must not be empty"));
            }
            String uploaderEmail = com.nutzycraft.backend.security.CurrentUser.email();
            long maxSize = 10 * 1024 * 1024;
            if (file.getSize() > maxSize) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "File size exceeds 10MB limit"));
            }

            // Validate file type
            String contentType = file.getContentType();
            if (contentType == null || !isValidFileType(contentType)) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Invalid file type. Allowed: images, PDF, PPTX"));
            }

            Job job = jobRepository.findById(jobId)
                    .orElseThrow(() -> new RuntimeException("Job not found"));
            requireJobParticipant(job);

            User uploader = userRepository.findByEmail(uploaderEmail)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            // Upload to private Neon S3 bucket
            Map<String, Object> uploadResult = fileUploadService.uploadPrivateFile(file, "shared-files/job-" + jobId);
            String objectKey = (String) uploadResult.get("key");
            String presignedUrl = (String) uploadResult.get("downloadUrl");

            String originalFilename = file.getOriginalFilename();
            String safeFileName = (originalFilename != null && !originalFilename.isBlank()) ? originalFilename : "file";

            // Save file metadata (do not persist expiring presigned URL)
            SharedFile sharedFile = new SharedFile();
            sharedFile.setJob(job);
            sharedFile.setFileName(safeFileName);
            sharedFile.setDownloadUrl(null);
            sharedFile.setPublicId(objectKey);
            sharedFile.setUploaderName(uploader.getFullName());
            sharedFile.setUploaderEmail(uploaderEmail);
            sharedFile.setUploaderId(uploader.getId());  // REQUIRED: Fix NOT NULL constraint
            sharedFile.setSize(file.getSize());

            SharedFile saved;
            try {
                saved = sharedFileRepository.save(sharedFile);
            } catch (Exception dbEx) {
                try {
                    fileUploadService.deletePrivateFile(objectKey);
                } catch (Exception ignored) {
                }
                throw dbEx;
            }

            Map<String, Object> response = new HashMap<>();
            response.put("id", saved.getId());
            response.put("fileName", saved.getFileName());
            response.put("downloadUrl", presignedUrl);
            response.put("uploaderName", saved.getUploaderName());
            response.put("size", saved.getSize());

            return ResponseEntity.ok(response);

        } catch (ResponseStatusException e) {
            throw e;
        } catch (IOException e) {
            return ResponseEntity.status(500)
                    .body(Map.of("error", "Upload failed: " + safeErrorMessage(e)));
        } catch (Exception e) {
            return ResponseEntity.status(500)
                    .body(Map.of("error", safeErrorMessage(e)));
        }
    }

    /**
     * Delete a shared file
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteFile(@PathVariable @NonNull Long id) {
        try {
            SharedFile file = sharedFileRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("File not found"));
            requireJobParticipant(file.getJob());

            // Delete from private object storage
            fileUploadService.deletePrivateFile(file.getPublicId());

            // Delete from database
            sharedFileRepository.deleteById(id);

            return ResponseEntity.ok(Map.of("message", "File deleted successfully"));

        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            return ResponseEntity.status(500)
                    .body(Map.of("error", safeErrorMessage(e)));
        }
    }

    /**
     * Delete all shared files for a job (called when job is completed)
     */
    @DeleteMapping("/job/{jobId}")
    @Transactional
    public ResponseEntity<?> deleteAllFilesForJob(@PathVariable Long jobId) {
        try {
            Job job = jobRepository.findById(jobId)
                    .orElseThrow(() -> new RuntimeException("Job not found"));
            requireJobParticipant(job);

            List<SharedFile> files = sharedFileRepository.findByJobId(jobId);

            // Delete each file from private object storage
            for (SharedFile file : files) {
                try {
                    fileUploadService.deletePrivateFile(file.getPublicId());
                } catch (Exception e) {
                    // Log error but continue with other files
                    System.err.println("Failed to delete file from storage: " + file.getPublicId());
                }
            }

            // Delete all from database
            sharedFileRepository.deleteByJobId(jobId);

            return ResponseEntity.ok(Map.of("message", "All files deleted successfully", "count", files.size()));

        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            return ResponseEntity.status(500)
                    .body(Map.of("error", safeErrorMessage(e)));
        }
    }

    private String safeErrorMessage(Exception e) {
        return (e.getMessage() != null && !e.getMessage().isBlank()) ? e.getMessage() : "Unexpected error";
    }

    /**
     * Validate file type
     */
    private boolean isValidFileType(String contentType) {
        String lower = contentType.toLowerCase();
        return lower.equals("image/jpeg") ||
               lower.equals("image/png") ||
               lower.equals("image/gif") ||
               lower.equals("image/jpg") ||
               lower.equals("image/webp") ||
               lower.equals("application/pdf") ||
               lower.equals("application/vnd.ms-powerpoint") ||
               lower.equals("application/vnd.openxmlformats-officedocument.presentationml.presentation");
    }
}
