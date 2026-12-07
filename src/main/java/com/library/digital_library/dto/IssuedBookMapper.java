package com.library.digital_library.dto;

import com.library.digital_library.entity.IssuedBook;

public class IssuedBookMapper {

    public static IssuedBookResponse toResponse(IssuedBook issuedBook) {

        IssuedBookResponse response = new IssuedBookResponse();

        response.setId(issuedBook.getId());

        response.setUserId(issuedBook.getUser().getId());
        response.setUserName(issuedBook.getUser().getName());

        response.setBookId(issuedBook.getBook().getId());
        response.setBookTitle(issuedBook.getBook().getTitle());

        response.setIssueDate(issuedBook.getIssueDate());
        response.setDueDate(issuedBook.getDueDate());
        response.setReturnDate(issuedBook.getReturnDate());

        response.setStatus(issuedBook.getStatus());

        return response;
    }
}