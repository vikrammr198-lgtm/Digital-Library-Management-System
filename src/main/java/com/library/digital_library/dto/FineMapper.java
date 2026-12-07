package com.library.digital_library.dto;

import com.library.digital_library.entity.Fine;

public class FineMapper {

    public static FineResponse toResponse(Fine fine) {

        FineResponse response = new FineResponse();

        response.setId(fine.getId());

        response.setIssuedBookId(
                fine.getIssuedBook().getId());

        response.setUserId(
                fine.getIssuedBook().getUser().getId());

        response.setUserName(
                fine.getIssuedBook().getUser().getName());

        response.setBookId(
                fine.getIssuedBook().getBook().getId());

        response.setBookTitle(
                fine.getIssuedBook().getBook().getTitle());

        response.setOverdueDays(fine.getOverdueDays());
        response.setAmount(fine.getAmount());
        response.setPaymentStatus(fine.getPaymentStatus());
        response.setPaidAt(fine.getPaidAt());

        return response;
    }
}