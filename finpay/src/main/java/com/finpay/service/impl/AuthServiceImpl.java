package com.finpay.service.impl;

import com.finpay.dto.request.CreateUserRequest;
import com.finpay.dto.request.LoginRequest;
import com.finpay.dto.response.LoginResponse;
import com.finpay.dto.response.UserResponse;
import com.finpay.entity.User;
import com.finpay.exception.EmailAlreadyExistsException;
import com.finpay.mapper.UserMapper;
import com.finpay.repository.UserRepository;
import com.finpay.security.JwtService;
import com.finpay.service.AuthService;
import lombok.AllArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.core.GrantedAuthority;

@Service
@AllArgsConstructor
public class AuthServiceImpl implements AuthService {
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;

    @Override
    public LoginResponse login(LoginRequest request) {

        // 1. Authenticate user credentials
        Authentication authentication =
                authenticationManager.authenticate(
                        new UsernamePasswordAuthenticationToken(
                                request.getEmail(),
                                request.getPassword()
                        )
                );

        // 2. Retrieve authenticated user details
        UserDetails userDetails =
                (UserDetails) authentication.getPrincipal();

        // 3. Extract authenticated user role
        String role = userDetails.getAuthorities()
                .stream()
                .map(GrantedAuthority::getAuthority)
                .filter(authority ->
                        authority.equals("ROLE_ADMIN") ||
                                authority.equals("ROLE_USER"))
                .findFirst()
                .orElseThrow(() ->
                        new IllegalStateException(
                                "User role not found"
                        ));

        // 4. Generate JWT containing the role
        String token = jwtService.generateToken(
                userDetails, role
        );

        // 5. Return authentication response
        return new LoginResponse(token, role);
    }


    @Override
    @Transactional
    public UserResponse register(CreateUserRequest request) {

        // 1. Check duplicate email
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new EmailAlreadyExistsException(
                    "Email already exists"
            );
        }
        User user = userMapper.toEntity(request);
        String encodedPassword =
                passwordEncoder.encode(request.getPassword());
        user.setPassword(encodedPassword);
        User savedUser =
                userRepository.save(user);
        return userMapper.toResponse(savedUser);
    }
}


