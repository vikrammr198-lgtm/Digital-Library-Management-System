package com.library.digital_library.repository;

import com.library.digital_library.entity.Reservation;
import com.library.digital_library.entity.ReservationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    // Find all reservations made by a particular user
    List<Reservation> findByUser_Id(Long userId);

    // Find all reservations for a particular book
    List<Reservation> findByBook_Id(Long bookId);

    // Find reservations based on their status
    List<Reservation> findByStatus(ReservationStatus status);

    // Find pending reservations made by a particular user
    List<Reservation> findByUser_IdAndStatus(Long userId, ReservationStatus status);

    boolean existsByUser_IdAndBook_IdAndStatus(
            Long userId,
            Long bookId,
            ReservationStatus status);

    boolean existsByBook_Id(Long bookId);
}