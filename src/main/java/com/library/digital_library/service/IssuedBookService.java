package com.library.digital_library.service;

import com.library.digital_library.repository.BookRepository;
import com.library.digital_library.repository.UserRepository;
import com.library.digital_library.repository.IssuedBookRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import com.library.digital_library.entity.Book;
import com.library.digital_library.entity.User;
import com.library.digital_library.exception.ResourceNotFoundException;
import com.library.digital_library.entity.IssuedBook;
import com.library.digital_library.entity.IssueStatus;
import com.library.digital_library.entity.Role;
import java.time.LocalDate;
import java.time.LocalDateTime;

import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
public class IssuedBookService {

    private final IssuedBookRepository issuedBookRepository;
    private final BookRepository bookRepository;
    private final UserRepository userRepository;
    private final FineService fineService;

    public IssuedBookService(
            IssuedBookRepository issuedBookRepository,
            BookRepository bookRepository,
            UserRepository userRepository,
            FineService fineService) {

        this.issuedBookRepository = issuedBookRepository;
        this.bookRepository = bookRepository;
        this.userRepository = userRepository;
        this.fineService = fineService;
    }

    @Transactional
    public IssuedBook issueBook(Long userId, Long bookId) {

        // 1. Find the user
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        // 2. Find the book
        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new IllegalArgumentException("Book not found"));

        // 3. Check book availability
        if (book.getAvailableCopies() <= 0) {
            throw new IllegalArgumentException("Book is not available");
        }

        // 4. Prevent duplicate active borrowing
        boolean alreadyIssued = issuedBookRepository.existsByUser_IdAndBook_IdAndStatusIn(
                userId,
                bookId,
                List.of(IssueStatus.ISSUED, IssueStatus.OVERDUE));

        if (alreadyIssued) {
            throw new IllegalArgumentException(
                    "You have already issued this book. Return it before borrowing again.");
        }

        // 4. Create issue record
        IssuedBook issuedBook = new IssuedBook();

        issuedBook.setUser(user);
        issuedBook.setBook(book);

        // 5. Set issue and due dates
        LocalDateTime issueDate = LocalDateTime.now();

        issuedBook.setIssueDate(issueDate);
        issuedBook.setDueDate(issueDate.plusDays(14));

        // 6. Set issue status
        issuedBook.setStatus(IssueStatus.ISSUED);

        // 7. Decrease available copies
        book.setAvailableCopies(book.getAvailableCopies() - 1);

        bookRepository.save(book);

        // 8. Save issue record
        return issuedBookRepository.save(issuedBook);
    }

    public List<IssuedBook> getIssuedBooksByUser(
            Long userId, User authenticatedUser) {

        // Verify ownership or ADMIN permission
        validateOwnershipOrAdmin(userId, authenticatedUser);

        // Check whether the requested user exists
        userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with ID: " + userId));

        return issuedBookRepository.findByUser_Id(userId);
    }

    public List<IssuedBook> getAllIssuedBooks() {
        return issuedBookRepository.findAll();
    }

    public List<IssuedBook> getIssuedBooksByStatus(IssueStatus status) {
        return issuedBookRepository.findByStatus(status);
    }

    @Transactional
    public IssuedBook returnBook(Long issuedBookId, Long requestingUserId) {

        // 1. Find the issue record
        IssuedBook issuedBook = issuedBookRepository.findById(issuedBookId)
                .orElseThrow(() -> new IllegalArgumentException("Issue record not found"));

        // Check whether the requesting user owns this issue record
        if (!issuedBook.getUser().getId().equals(requestingUserId)) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "You are not authorized to return this book");
        }

        // 2. Check whether the book is currently issued
        if (issuedBook.getStatus() == IssueStatus.RETURNED) {
            throw new IllegalArgumentException(
                    "This book has already been returned");
        }

        // 3. Set return date
        issuedBook.setReturnDate(LocalDateTime.now());

        // 4. Update status
        issuedBook.setStatus(IssueStatus.RETURNED);

        fineService.calculateFine(issuedBookId);

        // 5. Increase available copies
        Book book = issuedBook.getBook();
        book.setAvailableCopies(book.getAvailableCopies() + 1);

        // 6. Save changes
        bookRepository.save(book);

        return issuedBookRepository.save(issuedBook);
    }

    public IssuedBook getIssuedBookById(
            Long id, User authenticatedUser) {

        IssuedBook issuedBook = issuedBookRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Issue record not found with ID: " + id));

        validateOwnershipOrAdmin(
                issuedBook.getUser().getId(),
                authenticatedUser);

        return issuedBook;
    }

    public List<IssuedBook> getIssuedBooksByUserAndStatus(
            Long userId,
            IssueStatus status,
            User authenticatedUser) {

        // Verify ownership or ADMIN permission
        validateOwnershipOrAdmin(userId, authenticatedUser);

        return issuedBookRepository.findByUser_IdAndStatus(userId, status);
    }

    @Scheduled(cron = "0 0 0 * * *", zone = "Asia/Kolkata")
    @Transactional
    public void updateOverdueStatuses() {

        List<IssuedBook> issuedBooks = issuedBookRepository.findByStatus(IssueStatus.ISSUED);

        LocalDate today = LocalDate.now();

        for (IssuedBook issuedBook : issuedBooks) {

            LocalDate dueDate = issuedBook.getDueDate().toLocalDate();

            if (dueDate.isBefore(today)) {
                issuedBook.setStatus(IssueStatus.OVERDUE);
            }
        }
    }

    private void validateOwnershipOrAdmin(
            Long requestedUserId,
            User authenticatedUser) {

        boolean isAdmin = authenticatedUser.getRole() == Role.ADMIN;

        boolean isOwner = authenticatedUser.getId()
                .equals(requestedUserId);

        if (!isAdmin && !isOwner) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "You are not authorized to access this user's borrowing records");
        }
    }
}