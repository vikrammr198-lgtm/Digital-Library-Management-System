package com.library.digital_library.service;

import com.library.digital_library.repository.ReservationRepository;
import com.library.digital_library.repository.UserRepository;
import com.library.digital_library.repository.BookRepository;

import org.springframework.stereotype.Service;
import com.library.digital_library.entity.Book;
import com.library.digital_library.entity.User;
import com.library.digital_library.exception.ResourceNotFoundException;
import com.library.digital_library.entity.Reservation;
import com.library.digital_library.entity.ReservationStatus;
import com.library.digital_library.entity.Role;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class ReservationService {

    private final ReservationRepository reservationRepository;
    private final UserRepository userRepository;
    private final BookRepository bookRepository;

    public ReservationService(
            ReservationRepository reservationRepository,
            UserRepository userRepository,
            BookRepository bookRepository) {

        this.reservationRepository = reservationRepository;
        this.userRepository = userRepository;
        this.bookRepository = bookRepository;
    }

    public Reservation createReservation(Long userId, Long bookId) {

        // 1. Verify user
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with ID: " + userId));

        // 2. Verify book
        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Book not found with ID: " + bookId));

        if (book.getAvailableCopies() > 0) {
            throw new IllegalArgumentException(
                    "This book is currently available. You can issue it directly.");
        }

        // 3. Check existing active reservation
        boolean alreadyReserved = reservationRepository.existsByUser_IdAndBook_IdAndStatus(
                userId, bookId, ReservationStatus.PENDING);

        if (alreadyReserved) {
            throw new IllegalArgumentException(
                    "You have already reserved this book");
        }

        // 4. Create reservation
        Reservation reservation = new Reservation();

        reservation.setUser(user);
        reservation.setBook(book);
        reservation.setReservationDate(LocalDateTime.now());
        reservation.setStatus(ReservationStatus.PENDING);

        // 5. Save reservation
        return reservationRepository.save(reservation);
    }

    public List<Reservation> getReservationsByUser(
            Long userId,
            User authenticatedUser) {

        // Verify ownership or ADMIN permission
        validateOwnershipOrAdmin(userId, authenticatedUser);

        // Verify that the requested user exists
        userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with ID: " + userId));

        return reservationRepository.findByUser_Id(userId);
    }

    public Reservation cancelReservation(
            Long reservationId,
            User authenticatedUser) {

        // 1. Find reservation
        Reservation reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Reservation not found with ID: " + reservationId));

        // 2. Verify ownership or ADMIN permission
        validateOwnershipOrAdmin(
                reservation.getUser().getId(),
                authenticatedUser);

        // 3. Check reservation status
        if (reservation.getStatus() != ReservationStatus.PENDING) {
            throw new IllegalArgumentException(
                    "Only pending reservations can be cancelled");
        }

        // 4. Change status
        reservation.setStatus(ReservationStatus.CANCELLED);

        // 5. Save changes
        return reservationRepository.save(reservation);
    }

    public List<Reservation> getAllReservations() {
        return reservationRepository.findAll();
    }

    public Reservation getReservationById(
            Long reservationId,
            User authenticatedUser) {

        // 1. Find reservation
        Reservation reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Reservation not found with ID: " + reservationId));

        // 2. Verify ownership or ADMIN permission
        validateOwnershipOrAdmin(
                reservation.getUser().getId(),
                authenticatedUser);

        return reservation;
    }

    public List<Reservation> getReservationsByStatus(ReservationStatus status) {
        return reservationRepository.findByStatus(status);
    }

    private void validateOwnershipOrAdmin(
            Long requestedUserId,
            User authenticatedUser) {

        boolean isAdmin = authenticatedUser.getRole() == Role.ADMIN;

        boolean isOwner = authenticatedUser.getId()
                .equals(requestedUserId);

        if (!isAdmin && !isOwner) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "You are not authorized to access this reservation");
        }
    }

}