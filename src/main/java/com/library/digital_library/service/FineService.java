package com.library.digital_library.service;

import com.library.digital_library.repository.FineRepository;
import com.library.digital_library.repository.IssuedBookRepository;

import org.springframework.stereotype.Service;

import com.library.digital_library.entity.Fine;
import com.library.digital_library.entity.IssuedBook;
import com.library.digital_library.entity.IssueStatus;
import com.library.digital_library.entity.PaymentStatus;
import com.library.digital_library.exception.ResourceNotFoundException;

import org.springframework.transaction.annotation.Transactional;
import com.library.digital_library.entity.User;
import com.library.digital_library.entity.Role;
import org.springframework.security.access.AccessDeniedException;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class FineService {

        private final FineRepository fineRepository;
        private final IssuedBookRepository issuedBookRepository;

        public FineService(
                        FineRepository fineRepository,
                        IssuedBookRepository issuedBookRepository) {

                this.fineRepository = fineRepository;
                this.issuedBookRepository = issuedBookRepository;
        }

        @Transactional
        public Fine calculateFine(Long issuedBookId) {

                // 1. Find the issue record
                IssuedBook issuedBook = issuedBookRepository.findById(issuedBookId)
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Issue record not found with ID: " + issuedBookId));

                // 2. Check whether the book has been returned
                if (issuedBook.getStatus() != IssueStatus.RETURNED) {
                        throw new ResourceNotFoundException(
                                        "Fine can only be calculated after returning the book");
                }

                // 3. Check whether a fine already exists
                if (fineRepository.findByIssuedBook_Id(issuedBookId).isPresent()) {
                        throw new ResourceNotFoundException(
                                        "Fine has already been calculated for this issue");
                }

                // 4. Calculate overdue days
                long overdueDays = ChronoUnit.DAYS.between(
                                issuedBook.getDueDate().toLocalDate(),
                                issuedBook.getReturnDate().toLocalDate());

                // 5. No fine if returned on time
                if (overdueDays <= 0) {
                        return null;
                }

                // 6. Calculate fine amount (₹5 per day)
                BigDecimal amount = BigDecimal.valueOf(overdueDays)
                                .multiply(BigDecimal.valueOf(5));

                // 7. Create fine record
                Fine fine = new Fine();

                fine.setIssuedBook(issuedBook);
                fine.setOverdueDays((int) overdueDays);
                fine.setAmount(amount);
                fine.setPaymentStatus(PaymentStatus.PENDING);

                // 8. Save fine
                return fineRepository.save(fine);
        }

        public Fine getFineById(
                        Long fineId,
                        User authenticatedUser) {

                // 1. Find the fine
                Fine fine = fineRepository.findById(fineId)
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Fine not found with ID: " + fineId));

                // 2. Find the owner through IssuedBook
                Long ownerId = fine.getIssuedBook().getUser().getId();

                // 3. Verify ownership or ADMIN permission
                validateOwnershipOrAdmin(ownerId, authenticatedUser);

                return fine;
        }

        public List<Fine> getAllFines() {
                return fineRepository.findAll();
        }

        public List<Fine> getFinesByPaymentStatus(PaymentStatus paymentStatus) {
                return fineRepository.findByPaymentStatus(paymentStatus);
        }

        public Fine markFineAsPaid(
                        Long fineId,
                        User authenticatedUser) {

                // 1. Find the fine and verify ownership
                Fine fine = getFineById(fineId, authenticatedUser);

                // 2. Check payment status
                if (fine.getPaymentStatus() == PaymentStatus.PAID) {
                        throw new IllegalArgumentException("Fine has already been paid");
                }

                // 3. Update payment status
                fine.setPaymentStatus(PaymentStatus.PAID);

                // 4. Record payment date
                fine.setPaidAt(LocalDateTime.now());

                // 5. Save changes
                return fineRepository.save(fine);
        }

        public BigDecimal calculateCurrentFine(
                        Long issuedBookId,
                        User authenticatedUser) {

                // 1. Find the issue record
                IssuedBook issuedBook = issuedBookRepository.findById(issuedBookId)
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Issue record not found with ID: " + issuedBookId));

                // 2. Verify ownership or ADMIN permission
                validateOwnershipOrAdmin(
                                issuedBook.getUser().getId(),
                                authenticatedUser);

                // 3. Check whether the book is already returned
                if (issuedBook.getStatus() == IssueStatus.RETURNED) {
                        throw new IllegalArgumentException(
                                        "Book has already been returned. Check the final fine instead.");
                }

                // 4. Calculate overdue days
                long overdueDays = ChronoUnit.DAYS.between(
                                issuedBook.getDueDate().toLocalDate(),
                                LocalDate.now());

                // 5. No fine if the due date has not passed
                if (overdueDays <= 0) {
                        return BigDecimal.ZERO;
                }

                // 6. Calculate current fine (₹5 per day)
                return BigDecimal.valueOf(overdueDays)
                                .multiply(BigDecimal.valueOf(5));
        }

        private void validateOwnershipOrAdmin(
                        Long requestedUserId,
                        User authenticatedUser) {

                boolean isAdmin = authenticatedUser.getRole() == Role.ADMIN;

                boolean isOwner = authenticatedUser.getId()
                                .equals(requestedUserId);

                if (!isAdmin && !isOwner) {
                        throw new AccessDeniedException(
                                        "You are not authorized to access this fine");
                }
        }

        public List<Fine> getFinesByUserAndPaymentStatus(
                        Long userId,
                        PaymentStatus paymentStatus,
                        User authenticatedUser) {

                // 1. Verify ownership or ADMIN permission
                validateOwnershipOrAdmin(userId, authenticatedUser);

                // 2. Retrieve fines for that user and payment status
                return fineRepository.findByIssuedBook_User_IdAndPaymentStatus(
                                userId, paymentStatus);
        }
}