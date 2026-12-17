package com.enterprisestock.erp.config;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.security.authentication.TestingAuthenticationToken;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class JwtTokenProviderTest {
    private final String key = UUID.randomUUID().toString().repeat(2);
    private final JwtTokenProvider provider = new JwtTokenProvider(key, 60000);
    private final TestingAuthenticationToken user =
            new TestingAuthenticationToken("tester", null, "ROLE_OPERATOR");

    @Test
    void preservesIdentityAndAuthorities() {
        String token = provider.generateToken(user);
        assertTrue(provider.validateToken(token));
        assertEquals("tester", provider.getUsernameFromToken(token));
        assertEquals(List.of("ROLE_OPERATOR"), provider.getRolesFromToken(token));
    }

    @Test
    void rejectsExpiredToken() {
        assertFalse(provider.validateToken(new JwtTokenProvider(key, -10000).generateToken(user)));
    }

    @Test
    void rejectsTokenIssuedBeforeKeyRotation() {
        assertFalse(new JwtTokenProvider(UUID.randomUUID().toString().repeat(2), 60000)
                .validateToken(provider.generateToken(user)));
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"invalid", "a.b.c"})
    void rejectsMissingOrMalformedTokens(String value) {
        assertFalse(provider.validateToken(value));
    }
}
