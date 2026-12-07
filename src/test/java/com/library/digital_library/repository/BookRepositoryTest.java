package com.library.digital_library.repository;

import com.library.digital_library.entity.Book;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class BookRepositoryTest {

    @Autowired
    private BookRepository bookRepository;

    @Test
    void testSaveAndFindBookByIsbn() {

        // Create a book
        Book book = new Book();
        book.setTitle("Java Programming");
        book.setAuthor("James Gosling");
        book.setIsbn("TEST-ISBN-101");
        book.setCategory("Programming");
        book.setTotalCopies(5);
        book.setAvailableCopies(5);

        // Save the book
        bookRepository.save(book);

        // Retrieve the book using ISBN
        Optional<Book> result =
                bookRepository.findByIsbn("TEST-ISBN-101");

        // Verify the result
        assertThat(result).isPresent();
        assertThat(result.get().getTitle())
                .isEqualTo("Java Programming");
    }
}