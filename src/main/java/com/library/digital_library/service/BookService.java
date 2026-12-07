package com.library.digital_library.service;

import org.springframework.stereotype.Service;

import com.library.digital_library.entity.Book;
import com.library.digital_library.exception.ResourceNotFoundException;
import com.library.digital_library.repository.BookRepository;
import com.library.digital_library.repository.IssuedBookRepository;
import com.library.digital_library.repository.ReservationRepository;
import java.util.List;

@Service
public class BookService {

    private final BookRepository bookRepository;
    private final IssuedBookRepository issuedBookRepository;
    private final ReservationRepository reservationRepository;

    public BookService(
            BookRepository bookRepository,
            IssuedBookRepository issuedBookRepository,
            ReservationRepository reservationRepository) {

        this.bookRepository = bookRepository;
        this.issuedBookRepository = issuedBookRepository;
        this.reservationRepository = reservationRepository;
    }

    public Book addBook(Book book) {

        if (bookRepository.existsByIsbn(book.getIsbn())) {
            throw new IllegalArgumentException("Book with this ISBN already exists");
        }

        return bookRepository.save(book);
    }

    public List<Book> getAllBooks() {
        return bookRepository.findAll();
    }

    public Book getBookById(Long id) {

        return bookRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Book not found with ID: " + id));
    }

    public List<Book> searchBooksByTitle(String keyword) {
        return bookRepository.findByTitleContainingIgnoreCase(keyword);
    }

    public Book updateBook(Long id, Book updatedBook) {

        Book existingBook = getBookById(id);

        int issuedCopies = existingBook.getTotalCopies()
                - existingBook.getAvailableCopies();

        if (updatedBook.getTotalCopies() < issuedCopies) {
            throw new IllegalArgumentException(
                    "Total copies cannot be less than currently issued copies");
        }

        existingBook.setTitle(updatedBook.getTitle());
        existingBook.setAuthor(updatedBook.getAuthor());
        existingBook.setIsbn(updatedBook.getIsbn());
        existingBook.setCategory(updatedBook.getCategory());
        existingBook.setDescription(updatedBook.getDescription());

        existingBook.setTotalCopies(updatedBook.getTotalCopies());

        existingBook.setAvailableCopies(
                updatedBook.getTotalCopies() - issuedCopies);

        return bookRepository.save(existingBook);
    }

    public void deleteBook(Long id) {

        Book existingBook = getBookById(id);

        if (issuedBookRepository.existsByBook_Id(id)) {
            throw new IllegalArgumentException(
                    "Cannot delete this book because issue history exists");
        }

        if (reservationRepository.existsByBook_Id(id)) {
            throw new IllegalArgumentException(
                    "Cannot delete this book because reservation history exists");
        }

        bookRepository.delete(existingBook);
    }

}