package com.nutzycraft.backend.exception;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void handleResponseStatusException_preservesForbiddenStatus() {
        ResponseStatusException ex = new ResponseStatusException(HttpStatus.FORBIDDEN, "Not allowed");
        ResponseEntity<Map<String, String>> res = handler.handleResponseStatusException(ex);

        assertEquals(HttpStatus.FORBIDDEN, res.getStatusCode());
        assertEquals("Not allowed", res.getBody().get("error"));
    }

    @Test
    void handleRuntimeException_handlesNullMessageWithoutNpe() {
        ResponseEntity<Map<String, String>> res = handler.handleRuntimeException(new RuntimeException());

        assertEquals(HttpStatus.BAD_REQUEST, res.getStatusCode());
        assertEquals("Request failed", res.getBody().get("error"));
    }
}
