package com.library.digital_library.controller;

import com.library.digital_library.service.UserService;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import com.library.digital_library.dto.UserMapper;
import com.library.digital_library.dto.UserResponse;
import com.library.digital_library.entity.User;
import com.library.digital_library.security.JwtService;
import com.library.digital_library.dto.UpdateUserRequest;
import com.library.digital_library.dto.LoginRequest;
import com.library.digital_library.dto.LoginResponse;
import com.library.digital_library.dto.RegisterUserRequest;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final JwtService jwtService;

    public UserController(UserService userService, JwtService jwtService) {
        this.userService = userService;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> registerUser(
            @Valid @RequestBody RegisterUserRequest request) {

        User user = UserMapper.toEntity(request);
        User savedUser = userService.registerUser(user);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(UserMapper.toResponse(savedUser));
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request) {

        // 1. Verify user credentials
        User user = userService.loginUser(
                request.getEmail(),
                request.getPassword());

        // 2. Generate JWT token
        String token = jwtService.generateToken(
                user.getEmail(),
                user.getRole().name());

        // 3. Create login response
        LoginResponse response = new LoginResponse();

        response.setId(user.getId());
        response.setName(user.getName());
        response.setEmail(user.getEmail());
        response.setRole(user.getRole());

        // 4. Add JWT token to response
        response.setToken(token);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public UserResponse getUserById(
            @PathVariable Long id,
            @AuthenticationPrincipal User authenticatedUser) {

        User user = userService.getUserById(id, authenticatedUser);

        return UserMapper.toResponse(user);
    }

    @GetMapping
    public List<UserResponse> getAllUsers() {

        List<User> users = userService.getAllUsers();

        return users.stream()
                .map(UserMapper::toResponse)
                .toList();
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRequest request,
            @AuthenticationPrincipal User authenticatedUser) {

        User updatedUser = UserMapper.toEntity(request);

        User savedUser = userService.updateUser(
                id, updatedUser, authenticatedUser);

        UserResponse response = UserMapper.toResponse(savedUser);

        return ResponseEntity.ok(response);
    }

}