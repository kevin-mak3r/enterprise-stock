package com.enterprisestock.erp;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@ActiveProfiles("test")
class EnterpriseStockApplicationTests {
    private MockMvc mvc;

    @BeforeEach
    void setup(@Autowired WebApplicationContext context) {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    @ParameterizedTest
    @ValueSource(strings = {"/auth/me", "/products", "/inventory/balances", "/dashboard/summary"})
    void requiresAuthentication(String path) throws Exception {
        mvc.perform(get(path)).andExpect(status().isForbidden());
    }

    @Test
    void rejectsUnknownUser() throws Exception {
        mvc.perform(post("/auth/login").contentType("application/json")
                .content("{\"username\":\"absent\",\"password\":\"test-only\"}"))
                .andExpect(status().isUnauthorized());
    }

    @ParameterizedTest
    @ValueSource(strings = {"/products", "/warehouses", "/categories", "/suppliers",
            "/purchase-orders", "/transfers", "/inventory/balances", "/inventory/alerts"})
    void readsEmptyCatalogues(String path) throws Exception {
        mvc.perform(get(path).with(user("tester").roles("ADMIN")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.success").value(true));
    }
}
