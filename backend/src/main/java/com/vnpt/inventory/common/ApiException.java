package com.vnpt.inventory.common;

import org.springframework.http.HttpStatus;

import java.util.List;

/**
 * Loi nghiep vu tra ve cho giao dien. Co the kem danh sach loi chi tiet theo tung dong
 * (vi du: dong 12 trong file Excel bi trung Serial).
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final List<ErrorItem> errors;

    public ApiException(HttpStatus status, String message) {
        this(status, message, List.of());
    }

    public ApiException(HttpStatus status, String message, List<ErrorItem> errors) {
        super(message);
        this.status = status;
        this.errors = errors == null ? List.of() : List.copyOf(errors);
    }

    public HttpStatus getStatus() {
        return status;
    }

    public List<ErrorItem> getErrors() {
        return errors;
    }

    public static ApiException badRequest(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, message);
    }

    public static ApiException notFound(String message) {
        return new ApiException(HttpStatus.NOT_FOUND, message);
    }

    public static ApiException conflict(String message) {
        return new ApiException(HttpStatus.CONFLICT, message);
    }

    public static ApiException forbidden(String message) {
        return new ApiException(HttpStatus.FORBIDDEN, message);
    }
}
