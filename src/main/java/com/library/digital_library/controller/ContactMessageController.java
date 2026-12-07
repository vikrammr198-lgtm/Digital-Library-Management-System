package com.library.digital_library.controller;

import com.library.digital_library.dto.ContactMessageMapper;
import com.library.digital_library.dto.ContactMessageRequest;
import com.library.digital_library.dto.ContactMessageResponse;
import com.library.digital_library.entity.ContactMessage;
import com.library.digital_library.service.ContactMessageService;
import com.library.digital_library.entity.User;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;

@RestController
@RequestMapping("/api/contact-messages")
public class ContactMessageController {

    private final ContactMessageService contactMessageService;

    public ContactMessageController(
            ContactMessageService contactMessageService) {

        this.contactMessageService = contactMessageService;
    }

    @PostMapping
    public ResponseEntity<ContactMessageResponse> submitMessage(
            @Valid @RequestBody ContactMessageRequest request,
            @AuthenticationPrincipal User authenticatedUser) {

        ContactMessage message = ContactMessageMapper.toEntity(request);

        // Associate the message with the logged-in user, if available
        if (authenticatedUser != null) {
            message.setUser(authenticatedUser);
        }

        ContactMessage savedMessage = contactMessageService.submitMessage(message);

        ContactMessageResponse response = ContactMessageMapper.toResponse(savedMessage);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @GetMapping
    public List<ContactMessageResponse> getAllMessages() {

        List<ContactMessage> messages = contactMessageService.getAllMessages();

        return messages.stream()
                .map(ContactMessageMapper::toResponse)
                .toList();
    }

    @GetMapping("/{id}")
    public ContactMessageResponse getMessageById(
            @PathVariable Long id) {

        ContactMessage message = contactMessageService.getMessageById(id);

        return ContactMessageMapper.toResponse(message);
    }

    @GetMapping("/user/{userId}")
    public List<ContactMessageResponse> getMessagesByUser(
            @PathVariable Long userId,
            @AuthenticationPrincipal User authenticatedUser) {

        List<ContactMessage> messages = contactMessageService.getMessagesByUser(userId, authenticatedUser);

        return messages.stream()
                .map(ContactMessageMapper::toResponse)
                .toList();
    }
}