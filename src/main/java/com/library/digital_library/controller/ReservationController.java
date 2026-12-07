package com.library.digital_library.controller;

import com.library.digital_library.service.ReservationService;
import com.library.digital_library.dto.ReservationRequest;
import com.library.digital_library.dto.ReservationResponse;
import com.library.digital_library.dto.ReservationMapper;
import com.library.digital_library.entity.Reservation;
import com.library.digital_library.entity.ReservationStatus;

import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import java.util.List;
import com.library.digital_library.entity.User;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

@RestController
@RequestMapping("/api/reservations")
public class ReservationController {

    private final ReservationService reservationService;

    public ReservationController(ReservationService reservationService) {
        this.reservationService = reservationService;
    }

    @PostMapping
    public ResponseEntity<ReservationResponse> createReservation(
            @Valid @RequestBody ReservationRequest request,
            @AuthenticationPrincipal User authenticatedUser) {

        Reservation reservation = reservationService.createReservation(
                authenticatedUser.getId(),
                request.getBookId());

        ReservationResponse response = ReservationMapper.toResponse(reservation);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public List<ReservationResponse> getAllReservations() {

        List<Reservation> reservations = reservationService.getAllReservations();

        return reservations.stream()
                .map(ReservationMapper::toResponse)
                .toList();
    }

    @GetMapping("/{id}")
    public ReservationResponse getReservationById(
            @PathVariable Long id,
            @AuthenticationPrincipal User authenticatedUser) {

        Reservation reservation = reservationService.getReservationById(
                id, authenticatedUser);

        return ReservationMapper.toResponse(reservation);
    }

    @GetMapping("/user/{userId}")
    public List<ReservationResponse> getReservationsByUser(
            @PathVariable Long userId,
            @AuthenticationPrincipal User authenticatedUser) {

        List<Reservation> reservations = reservationService.getReservationsByUser(
                userId, authenticatedUser);

        return reservations.stream()
                .map(ReservationMapper::toResponse)
                .toList();
    }

    @GetMapping("/status/{status}")
    public List<ReservationResponse> getReservationsByStatus(
            @PathVariable ReservationStatus status) {

        List<Reservation> reservations = reservationService.getReservationsByStatus(status);

        return reservations.stream()
                .map(ReservationMapper::toResponse)
                .toList();
    }

    @PutMapping("/{id}/cancel")
    public ReservationResponse cancelReservation(
            @PathVariable Long id,
            @AuthenticationPrincipal User authenticatedUser) {

        Reservation reservation = reservationService.cancelReservation(
                id, authenticatedUser);

        return ReservationMapper.toResponse(reservation);
    }
}