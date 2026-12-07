package com.library.digital_library.repository;

import com.library.digital_library.entity.Book;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BookRepository extends JpaRepository<Book, Long> {

    // Find a book using its ISBN
    Optional<Book> findByIsbn(String isbn);

    // Find books written by a particular author
    List<Book> findByAuthor(String author);

    // Search books using a partial title (case-insensitive)
    List<Book> findByTitleContainingIgnoreCase(String keyword);

    // Find books belonging to a particular category
    List<Book> findByCategory(String category);

    // Find books having available copies
    List<Book> findByAvailableCopiesGreaterThan(Integer count);

    // Check whether a book with the given ISBN exists
    boolean existsByIsbn(String isbn);

}