package com.library.digital_library.repository;

import com.library.digital_library.entity.IssueStatus;
import com.library.digital_library.entity.IssuedBook;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface IssuedBookRepository extends JpaRepository<IssuedBook, Long> {

    // Find all borrowing records belonging to a particular user
    List<IssuedBook> findByUser_Id(Long userId);

    // Find all borrowing records for a particular book
    List<IssuedBook> findByBook_Id(Long bookId);

    // Find borrowing records by their status
    List<IssuedBook> findByStatus(IssueStatus status);

    // Find currently issued books belonging to a particular user
    List<IssuedBook> findByUser_IdAndStatus(Long userId, IssueStatus status);

    boolean existsByBook_Id(Long bookId);

    boolean existsByUser_IdAndBook_IdAndStatusIn(
            Long userId,
            Long bookId,
            List<IssueStatus> statuses);
}