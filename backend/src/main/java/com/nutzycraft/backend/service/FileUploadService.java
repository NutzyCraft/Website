package com.nutzycraft.backend.service;

import com.nutzycraft.backend.config.S3Config;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

import java.io.IOException;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;

@Service
public class FileUploadService {

    public static final int PRESIGNED_URL_MINUTES = 15;
    private static final Duration PRESIGNED_URL_DURATION = Duration.ofMinutes(PRESIGNED_URL_MINUTES);

    private final S3Client s3Client;
    private final S3Presigner s3Presigner;
    private final String publicBucket;
    private final String privateBucket;
    private final String publicUrlPrefix;

    public FileUploadService(
            S3Client s3Client,
            S3Presigner s3Presigner,
            @Value("${s3.endpoint}") String endpoint,
            @Value("${s3.public-bucket:media}") String publicBucket,
            @Value("${s3.private-bucket:sensitive-docs}") String privateBucket) {
        this.s3Client = s3Client;
        this.s3Presigner = s3Presigner;
        this.publicBucket = S3Config.clean(publicBucket);
        this.privateBucket = S3Config.clean(privateBucket);

        String cleanEndpoint = S3Config.clean(endpoint);
        while (cleanEndpoint.endsWith("/")) {
            cleanEndpoint = cleanEndpoint.substring(0, cleanEndpoint.length() - 1);
        }
        this.publicUrlPrefix = cleanEndpoint + "/" + this.publicBucket + "/";
    }

    public String uploadFile(MultipartFile file) throws IOException {
        return uploadPublicFile(file, "uploads");
    }

    public String uploadPublicFile(MultipartFile file, String folder) throws IOException {
        String key = buildObjectKey(folder, file.getOriginalFilename());
        putObject(publicBucket, key, file);
        return publicUrlPrefix + key;
    }

    public Map<String, Object> uploadPrivateFile(MultipartFile file, String folder) throws IOException {
        String key = buildObjectKey(folder, file.getOriginalFilename());
        putObject(privateBucket, key, file);
        String presignedUrl = generatePresignedGetUrl(key);
        return Map.of(
                "key", key,
                "downloadUrl", presignedUrl
        );
    }

    public String uploadPrivateBytes(byte[] bytes, String folder, String originalFilename, String verifiedContentType) {
        String key = buildObjectKey(folder, originalFilename);
        String contentType = (verifiedContentType != null && !verifiedContentType.isBlank())
                ? verifiedContentType
                : "application/octet-stream";
        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(privateBucket)
                .key(key)
                .contentType(contentType)
                .build();
        s3Client.putObject(request, RequestBody.fromBytes(bytes));
        return key;
    }

    public String generatePresignedGetUrl(String objectKey) {
        return generatePresignedGetUrl(objectKey, null, false);
    }

    public String generatePresignedGetUrl(String objectKey, String responseContentType, boolean inlineDisposition) {
        GetObjectRequest.Builder builder = GetObjectRequest.builder()
                .bucket(privateBucket)
                .key(objectKey);
        if (responseContentType != null && !responseContentType.isBlank()) {
            builder.responseContentType(responseContentType);
        }
        if (inlineDisposition) {
            String safeName = sanitizeFilename(objectKey);
            builder.responseContentDisposition("inline; filename=\"" + safeName + "\"");
        }
        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(PRESIGNED_URL_DURATION)
                .getObjectRequest(builder.build())
                .build();
        return s3Presigner.presignGetObject(presignRequest).url().toString();
    }

    public void deletePrivateFile(String objectKey) {
        if (objectKey == null || objectKey.isBlank()) {
            return;
        }
        s3Client.deleteObject(DeleteObjectRequest.builder()
                .bucket(privateBucket)
                .key(objectKey)
                .build());
    }

    public boolean isManagedPublicUrl(String url) {
        return url != null && url.startsWith(publicUrlPrefix);
    }

    public void deletePublicFileByUrl(String url) {
        if (!isManagedPublicUrl(url)) {
            return;
        }
        String key = url.substring(publicUrlPrefix.length());
        int queryIdx = key.indexOf('?');
        if (queryIdx >= 0) {
            key = key.substring(0, queryIdx);
        }
        if (key.isBlank()) {
            return;
        }
        s3Client.deleteObject(DeleteObjectRequest.builder()
                .bucket(publicBucket)
                .key(key)
                .build());
    }

    private void putObject(String bucket, String key, MultipartFile file) throws IOException {
        String contentType = file.getContentType();
        if (contentType == null || contentType.isBlank()) {
            contentType = "application/octet-stream";
        }
        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .contentType(contentType)
                .build();
        s3Client.putObject(request, RequestBody.fromBytes(file.getBytes()));
    }

    private String buildObjectKey(String folder, String originalFilename) {
        String safeFolder = sanitizeFolder(folder);
        String safeName = sanitizeFilename(originalFilename);
        return safeFolder + "/" + UUID.randomUUID() + "-" + safeName;
    }

    private String sanitizeFolder(String folder) {
        if (folder == null || folder.isBlank()) {
            return "uploads";
        }
        String cleaned = folder.trim().replaceAll("[^a-zA-Z0-9/_-]", "");
        cleaned = cleaned.replaceAll("/+", "/").replaceAll("^/+|/+$", "");
        return cleaned.isEmpty() ? "uploads" : cleaned;
    }

    private String sanitizeFilename(String originalFilename) {
        if (originalFilename == null || originalFilename.isBlank()) {
            return "file";
        }
        String baseName = originalFilename.replace('\\', '/');
        int lastSlash = baseName.lastIndexOf('/');
        if (lastSlash >= 0) {
            baseName = baseName.substring(lastSlash + 1);
        }
        String sanitized = baseName.replaceAll("[^a-zA-Z0-9._-]", "_");
        return sanitized.isEmpty() ? "file" : sanitized;
    }
}
