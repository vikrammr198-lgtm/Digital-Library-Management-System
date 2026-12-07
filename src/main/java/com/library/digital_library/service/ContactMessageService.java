package com.library.digital_library.service;

import com.library.digital_library.repository.ContactMessageRepository;

import org.springframework.stereotype.Service;
import com.library.digital_library.entity.User;
import com.library.digital_library.entity.Role;
import org.springframework.security.access.AccessDeniedException;
import com.library.digital_library.entity.ContactMessage;
import com.library.digital_library.exception.ResourceNotFoundException;

import java.util.List;

@Service
public class ContactMessageService {

    private final ContactMessageRepository contactMessageRepository;

    public ContactMessageService(
            ContactMessageRepository contactMessageRepository) {

        this.contactMessageRepository = contactMessageRepository;
    }

    public ContactMessage submitMessage(ContactMessage message) {

        return contactMessageRepository.save(message);
    }

    public List<ContactMessage> getAllMessages() {
        return contactMessageRepository.findAll();
    }

    public ContactMessage getMessageById(Long id) {

        return contactMessageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Contact message not found with ID: " + id));
    }

    public void deleteMessage(Long id) {

        // 1. Check whether the message exists
        ContactMessage message = getMessageById(id);

        // 2. Delete the message
        contactMessageRepository.delete(message);
    }

    private void validateOwnershipOrAdmin(
            Long requestedUserId,
            User authenticatedUser) {

        boolean isAdmin = authenticatedUser.getRole() == Role.ADMIN;

        boolean isOwner = authenticatedUser.getId()
                .equals(requestedUserId);

        if (!isAdmin && !isOwner) {
            throw new AccessDeniedException(
                    "You are not authorized to access these contact messages");
        }
    }

    public List<ContactMessage> getMessagesByUser(
            Long userId,
            User authenticatedUser) {

        validateOwnershipOrAdmin(userId, authenticatedUser);

        return contactMessageRepository.findByUser_Id(userId);
    }
}