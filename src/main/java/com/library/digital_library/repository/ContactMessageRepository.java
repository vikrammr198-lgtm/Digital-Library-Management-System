package com.library.digital_library.repository;
import java.util.List;
import com.library.digital_library.entity.ContactMessage;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ContactMessageRepository extends JpaRepository<ContactMessage, Long> {

    List<ContactMessage> findByUser_Id(Long userId);

}