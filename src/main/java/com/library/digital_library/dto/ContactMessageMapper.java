package com.library.digital_library.dto;

import com.library.digital_library.entity.ContactMessage;

public class ContactMessageMapper {

    public static ContactMessage toEntity(
            ContactMessageRequest request) {

        ContactMessage message = new ContactMessage();

        message.setName(request.getName());
        message.setEmail(request.getEmail());
        message.setSubject(request.getSubject());
        message.setMessage(request.getMessage());

        return message;
    }

    public static ContactMessageResponse toResponse(
            ContactMessage message) {

        ContactMessageResponse response = new ContactMessageResponse();

        response.setId(message.getId());
        response.setName(message.getName());
        response.setEmail(message.getEmail());
        response.setSubject(message.getSubject());
        response.setMessage(message.getMessage());
        response.setCreatedAt(message.getCreatedAt());

        return response;
    }
}