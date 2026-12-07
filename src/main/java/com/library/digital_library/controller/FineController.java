package com.library.digital_library.controller;

import com.library.digital_library.dto.FineMapper;
import com.library.digital_library.dto.FineResponse;
import com.library.digital_library.entity.Fine;
import com.library.digital_library.entity.PaymentStatus;
import com.library.digital_library.service.FineService;
import com.library.digital_library.entity.User;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/fines")
public class FineController {

    private final FineService fineService;

    public FineController(FineService fineService) {
        this.fineService = fineService;
    }

    @GetMapping
    public List<FineResponse> getAllFines() {

        List<Fine> fines = fineService.getAllFines();

        return fines.stream()
                .map(FineMapper::toResponse)
                .toList();
    }

    @GetMapping("/{id}")
    public FineResponse getFineById(
            @PathVariable Long id,
            @AuthenticationPrincipal User authenticatedUser) {

        Fine fine = fineService.getFineById(id, authenticatedUser);

        return FineMapper.toResponse(fine);
    }

    @GetMapping("/status/{status}")
    public List<FineResponse> getFinesByPaymentStatus(
            @PathVariable PaymentStatus status) {

        List<Fine> fines = fineService.getFinesByPaymentStatus(status);

        return fines.stream()
                .map(FineMapper::toResponse)
                .toList();
    }

    @PutMapping("/{id}/pay")
    public FineResponse markFineAsPaid(
            @PathVariable Long id,
            @AuthenticationPrincipal User authenticatedUser) {

        Fine fine = fineService.markFineAsPaid(id, authenticatedUser);

        return FineMapper.toResponse(fine);
    }

    @GetMapping("/current/{issuedBookId}")
    public BigDecimal getCurrentFine(
            @PathVariable Long issuedBookId,
            @AuthenticationPrincipal User authenticatedUser) {

        return fineService.calculateCurrentFine(
                issuedBookId, authenticatedUser);
    }

    @GetMapping("/user/{userId}/status/{status}")
    public List<FineResponse> getFinesByUserAndPaymentStatus(
            @PathVariable Long userId,
            @PathVariable PaymentStatus status,
            @AuthenticationPrincipal User authenticatedUser) {

        List<Fine> fines = fineService.getFinesByUserAndPaymentStatus(
                userId, status, authenticatedUser);

        return fines.stream()
                .map(FineMapper::toResponse)
                .toList();
    }
}