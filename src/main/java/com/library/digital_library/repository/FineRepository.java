package com.library.digital_library.repository;

import com.library.digital_library.entity.Fine;
import com.library.digital_library.entity.PaymentStatus;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FineRepository extends JpaRepository<Fine, Long> {

    Optional<Fine> findByIssuedBook_Id(Long issuedBookId);

    List<Fine> findByPaymentStatus(PaymentStatus paymentStatus);

    List<Fine> findByIssuedBook_User_IdAndPaymentStatus(
        Long userId,
        PaymentStatus paymentStatus);
}