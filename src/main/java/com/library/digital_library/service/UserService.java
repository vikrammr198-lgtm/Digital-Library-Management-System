package com.library.digital_library.service;

import com.library.digital_library.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.library.digital_library.entity.User;
import com.library.digital_library.exception.InvalidCredentialsException;
import com.library.digital_library.exception.ResourceNotFoundException;
import com.library.digital_library.entity.Role;
import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public User registerUser(User user) {

        if (userRepository.existsByEmail(user.getEmail())) {
            throw new IllegalArgumentException("Email is already registered");
        }

        String encodedPassword = passwordEncoder.encode(user.getPassword());

        user.setPassword(encodedPassword);
        user.setRole(Role.USER);

        return userRepository.save(user);
    }

    public User getUserById(Long id, User authenticatedUser) {

        validateOwnershipOrAdmin(id, authenticatedUser);

        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with ID: " + id));
    }

    public User getUserByEmail(String email) {

        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found with email: " + email));
    }

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public User updateUser(
            Long id,
            User updatedUser,
            User authenticatedUser) {

        validateOwnershipOrAdmin(id, authenticatedUser);

        User existingUser = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with ID: " + id));

        if (userRepository.existsByEmailAndIdNot(
                updatedUser.getEmail(), id)) {

            throw new IllegalArgumentException(
                    "Email is already registered by another user");
        }

        existingUser.setName(updatedUser.getName());
        existingUser.setEmail(updatedUser.getEmail());

        return userRepository.save(existingUser);
    }

    public User loginUser(String email, String password) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new InvalidCredentialsException(
                        "Invalid email or password"));

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new InvalidCredentialsException(
                    "Invalid email or password");
        }

        return user;
    }

    private void validateOwnershipOrAdmin(
            Long requestedUserId,
            User authenticatedUser) {

        boolean isAdmin = authenticatedUser.getRole() == Role.ADMIN;

        boolean isOwner = authenticatedUser.getId()
                .equals(requestedUserId);

        if (!isAdmin && !isOwner) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "You are not authorized to access this user's profile");
        }
    }

}