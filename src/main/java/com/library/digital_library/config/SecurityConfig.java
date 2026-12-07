package com.library.digital_library.config;

import com.library.digital_library.security.JwtAuthenticationFilter;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.boot.web.servlet.FilterRegistrationBean;

@Configuration
public class SecurityConfig {

        private final JwtAuthenticationFilter jwtAuthenticationFilter;

        public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
                this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        }

        @Bean
        public SecurityFilterChain securityFilterChain(HttpSecurity http)
                        throws Exception {

                http
                                .csrf(csrf -> csrf.disable())

                                .sessionManagement(session -> session
                                                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                                .authorizeHttpRequests(auth -> auth

                                                // Public frontend resources
                                                .requestMatchers(
                                                                "/",
                                                                "/index.html",
                                                                "/login.html",
                                                                "/register.html",
                                                                "/dashboard.html",
                                                                "/admin-dashboard.html",
                                                                "/css/**",
                                                                "/js/**",
                                                                "/images/**",
                                                                "/favicon.ico")
                                                .permitAll()

                                                // Public endpoints
                                                .requestMatchers(
                                                                "/api/users/register",
                                                                "/api/users/login")
                                                .permitAll()

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/books",
                                                                "/api/books/**")
                                                .permitAll()

                                                // ADMIN only
                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/books")
                                                .hasRole("ADMIN")

                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/books/**")
                                                .hasRole("ADMIN")

                                                .requestMatchers(
                                                                HttpMethod.DELETE,
                                                                "/api/books/**")
                                                .hasRole("ADMIN")

                                                // Allow Spring Boot error dispatch
                                                .requestMatchers("/error").permitAll()

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/users")
                                                .hasRole("ADMIN")

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/users/*")
                                                .hasAnyRole("USER", "ADMIN")

                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/users/*")
                                                .hasAnyRole("USER", "ADMIN")

                                                // ADMIN can view all issued books
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/issued-books")
                                                .hasRole("ADMIN")

                                                // ADMIN can filter issued books by status
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/issued-books/status/**")
                                                .hasRole("ADMIN")

                                                // Authenticated users can issue and return books
                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/issued-books")
                                                .hasAnyRole("USER", "ADMIN")

                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/issued-books/*/return")
                                                .hasAnyRole("USER", "ADMIN")

                                                // ADMIN can view all reservations
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/reservations")
                                                .hasRole("ADMIN")

                                                // ADMIN can filter reservations by status
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/reservations/status/**")
                                                .hasRole("ADMIN")

                                                // USER and ADMIN can create reservations
                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/reservations")
                                                .hasAnyRole("USER", "ADMIN")

                                                // USER and ADMIN can cancel reservations
                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/reservations/*/cancel")
                                                .hasAnyRole("USER", "ADMIN")

                                                // USER and ADMIN can view fines belonging to a specific user
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/fines/user/**")
                                                .hasAnyRole("USER", "ADMIN")

                                                // ADMIN can view all fines
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/fines")
                                                .hasRole("ADMIN")

                                                // ADMIN can filter all fines by payment status
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/fines/status/**")
                                                .hasRole("ADMIN")

                                                // USER and ADMIN can pay fines
                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/fines/*/pay")
                                                .hasAnyRole("USER", "ADMIN")

                                                // Anyone can submit a contact message
                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/contact-messages")
                                                .permitAll()

                                                // USER and ADMIN can access user-specific messages
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/contact-messages/user/**")
                                                .hasAnyRole("USER", "ADMIN")

                                                // ADMIN can view all contact messages
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/contact-messages")
                                                .hasRole("ADMIN")

                                                // ADMIN can view an individual contact message by ID
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/contact-messages/*")
                                                .hasRole("ADMIN")

                                                // Everything else requires authentication
                                                .anyRequest().authenticated())
                                .exceptionHandling(exception -> exception
                                                .authenticationEntryPoint(
                                                                new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                                .addFilterBefore(
                                                jwtAuthenticationFilter,
                                                UsernamePasswordAuthenticationFilter.class);

                return http.build();
        }

        @Bean
        public FilterRegistrationBean<JwtAuthenticationFilter> jwtFilterRegistration(
                        JwtAuthenticationFilter filter) {

                FilterRegistrationBean<JwtAuthenticationFilter> registration = new FilterRegistrationBean<>(filter);

                registration.setEnabled(false);

                return registration;
        }
}