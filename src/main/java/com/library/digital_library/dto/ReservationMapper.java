package com.library.digital_library.dto;

import com.library.digital_library.entity.Reservation;

public class ReservationMapper {

    public static ReservationResponse toResponse(Reservation reservation) {

        ReservationResponse response = new ReservationResponse();

        response.setId(reservation.getId());

        response.setUserId(reservation.getUser().getId());
        response.setUserName(reservation.getUser().getName());

        response.setBookId(reservation.getBook().getId());
        response.setBookTitle(reservation.getBook().getTitle());

        response.setReservationDate(reservation.getReservationDate());
        response.setStatus(reservation.getStatus());

        return response;
    }
}