package com.library.digital_library.test;

import com.library.digital_library.repository.BookRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class RepositoryTest implements CommandLineRunner {

    private final BookRepository bookRepository;

    public RepositoryTest(BookRepository bookRepository) {
        this.bookRepository = bookRepository;
    }

    @Override
    public void run(String... args) {

        System.out.println("Repository is working!");

    }
}