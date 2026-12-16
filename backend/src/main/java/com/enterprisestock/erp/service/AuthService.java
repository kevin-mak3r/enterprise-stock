package com.enterprisestock.erp.service;

import com.enterprisestock.erp.config.JwtTokenProvider;
import com.enterprisestock.erp.exception.BusinessException;
import com.enterprisestock.erp.exception.ResourceNotFoundException;
import com.enterprisestock.erp.model.dto.AuthRequest;
import com.enterprisestock.erp.model.dto.AuthResponse;
import com.enterprisestock.erp.model.entity.Permission;
import com.enterprisestock.erp.model.entity.Role;
import com.enterprisestock.erp.model.entity.User;
import com.enterprisestock.erp.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

    @Transactional(readOnly = true)
    public AuthResponse login(AuthRequest request) {
        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new BadCredentialsException("Usuario o contraseña incorrectos"));

        if (user.getIsActive() != 1) {
            throw new BusinessException("ACCOUNT_DISABLED", "La cuenta de usuario está desactivada");
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new BadCredentialsException("Usuario o contraseña incorrectos");
        }

        List<String> roleNames = user.getRoles().stream()
                .map(Role::getName)
                .collect(Collectors.toList());

        List<String> permissionNames = new ArrayList<>();
        for (Role r : user.getRoles()) {
            for (Permission p : r.getPermissions()) {
                if (!permissionNames.contains(p.getName())) {
                    permissionNames.add(p.getName());
                }
            }
        }

        List<SimpleGrantedAuthority> authorities = roleNames.stream()
                .map(SimpleGrantedAuthority::new)
                .collect(Collectors.toList());

        Authentication authentication = new UsernamePasswordAuthenticationToken(
                user.getUsername(), null, authorities
        );

        String token = tokenProvider.generateToken(authentication);

        return AuthResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .userId(user.getUserId())
                .username(user.getUsername())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .roles(roleNames)
                .permissions(permissionNames)
                .build();
    }

    @Transactional(readOnly = true)
    public User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null || auth.getName().equals("anonymousUser")) {
            // Default to admin user for development or unauthenticated contexts if needed
            return userRepository.findByUsername("admin")
                    .orElseThrow(() -> new ResourceNotFoundException("Usuario no autenticado"));
        }
        return userRepository.findByUsername(auth.getName())
                .orElseThrow(() -> new ResourceNotFoundException("Usuario", "username", auth.getName()));
    }
}
