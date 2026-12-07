package com.library.digital_library.controller;

import com.library.digital_library.service.IssuedBookService;
import org.springframework.web.bind.annotation.*;
import com.library.digital_library.dto.IssueBookRequest;
import com.library.digital_library.dto.IssuedBookMapper;
import com.library.digital_library.dto.IssuedBookResponse;
import com.library.digital_library.entity.IssueStatus;
import com.library.digital_library.entity.IssuedBook;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import java.util.List;
import jakarta.validation.Valid;
import com.library.digital_library.entity.User;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

@RestController
@RequestMapping("/api/issued-books")
public class IssuedBookController {

    private final IssuedBookService issuedBookService;

    public IssuedBookController(IssuedBookService issuedBookService) {
        this.issuedBookService = issuedBookService;
    }

    @PostMapping
    public ResponseEntity<IssuedBookResponse> issueBook(
            @Valid @RequestBody IssueBookRequest request,
            @AuthenticationPrincipal User authenticatedUser) {

        IssuedBook issuedBook = issuedBookService.issueBook(
                authenticatedUser.getId(),
                request.getBookId());

        IssuedBookResponse response = IssuedBookMapper.toResponse(issuedBook);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public List<IssuedBookResponse> getAllIssuedBooks() {

        List<IssuedBook> issuedBooks = issuedBookService.getAllIssuedBooks();

        return issuedBooks.stream()
                .map(IssuedBookMapper::toResponse)
                .toList();
    }

    @GetMapping("/{id}")
    public IssuedBookResponse getIssuedBookById(
            @PathVariable Long id,
            @AuthenticationPrincipal User authenticatedUser) {

        IssuedBook issuedBook = issuedBookService.getIssuedBookById(id, authenticatedUser);

        return IssuedBookMapper.toResponse(issuedBook);
    }

    @GetMapping("/user/{userId}")
    public List<IssuedBookResponse> getIssuedBooksByUser(
            @PathVariable Long userId,
            @AuthenticationPrincipal User authenticatedUser) {

        List<IssuedBook> issuedBooks = issuedBookService.getIssuedBooksByUser(
                userId, authenticatedUser);

        return issuedBooks.stream()
                .map(IssuedBookMapper::toResponse)
                .toList();
    }

    @GetMapping("/status/{status}")
    public List<IssuedBookResponse> getIssuedBooksByStatus(
            @PathVariable IssueStatus status) {

        List<IssuedBook> issuedBooks = issuedBookService.getIssuedBooksByStatus(status);

        return issuedBooks.stream()
                .map(IssuedBookMapper::toResponse)
                .toList();
    }

    @GetMapping("/user/{userId}/status/{status}")
    public List<IssuedBookResponse> getIssuedBooksByUserAndStatus(
            @PathVariable Long userId,
            @PathVariable IssueStatus status,
            @AuthenticationPrincipal User authenticatedUser) {

        List<IssuedBook> issuedBooks = issuedBookService.getIssuedBooksByUserAndStatus(
                userId, status, authenticatedUser);

        return issuedBooks.stream()
                .map(IssuedBookMapper::toResponse)
                .toList();
    }

    @PutMapping("/{id}/return")
    public ResponseEntity<IssuedBookResponse> returnBook(
            @PathVariable Long id,
            @AuthenticationPrincipal User authenticatedUser) {

        IssuedBook returnedBook = issuedBookService.returnBook(
                id,
                authenticatedUser.getId());

        IssuedBookResponse response = IssuedBookMapper.toResponse(returnedBook);

        return ResponseEntity.ok(response);
    }

}