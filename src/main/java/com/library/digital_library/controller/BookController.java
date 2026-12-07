package com.library.digital_library.controller;

import com.library.digital_library.service.BookService;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;

import com.library.digital_library.dto.BookMapper;
import com.library.digital_library.dto.BookResponse;
import com.library.digital_library.entity.Book;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.GetMapping;
import com.library.digital_library.dto.BookRequest;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.RequestParam;
import java.util.List;

@RestController
@RequestMapping("/api/books")
public class BookController {

    private final BookService bookService;

    public BookController(BookService bookService) {
        this.bookService = bookService;
    }

    @GetMapping
    public List<BookResponse> getAllBooks() {

        List<Book> books = bookService.getAllBooks();

        return books.stream()
                .map(BookMapper::toResponse)
                .toList();
    }

    @GetMapping("/{id}")
    public BookResponse getBookById(@PathVariable Long id) {

        Book book = bookService.getBookById(id);

        return BookMapper.toResponse(book);
    }

    @PostMapping
    public ResponseEntity<BookResponse> addBook(
            @Valid @RequestBody BookRequest request) {

        Book book = BookMapper.toEntity(request);

        Book savedBook = bookService.addBook(book);

        BookResponse response = BookMapper.toResponse(savedBook);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<BookResponse> updateBook(
            @PathVariable Long id,
            @Valid @RequestBody BookRequest request) {

        Book updatedBook = BookMapper.toEntity(request);

        Book savedBook = bookService.updateBook(id, updatedBook);

        BookResponse response = BookMapper.toResponse(savedBook);

        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBook(@PathVariable Long id) {

        bookService.deleteBook(id);

        return ResponseEntity.noContent().build();
    }

    @GetMapping("/search")
    public List<BookResponse> searchBooks(@RequestParam String keyword) {

        List<Book> books = bookService.searchBooksByTitle(keyword);

        return books.stream()
                .map(BookMapper::toResponse)
                .toList();
    }

    

}