package com.badminton.backend.controller;

import com.badminton.backend.entity.CourtPosition;
import com.badminton.backend.entity.PositionPairShotRule;
import com.badminton.backend.entity.ShotType;
import com.badminton.backend.service.CourtPositionService;
import com.badminton.backend.service.PositionPairShotRuleService;
import com.badminton.backend.service.ShotTypeService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(PracticeConfigController.class)
@Import({com.badminton.backend.config.SecurityConfig.class, ApiExceptionHandler.class})
@TestPropertySource(properties = {
        "supabase.url=https://example.supabase.co",
        "supabase.jwt.issuer=https://example.supabase.co/auth/v1"
})
class PracticeConfigControllerTest {
    @Autowired
    MockMvc mockMvc;

    @MockitoBean
    CourtPositionService courtPositionService;

    @MockitoBean
    ShotTypeService shotTypeService;

    @MockitoBean
    PositionPairShotRuleService positionPairShotRuleService;

    @MockitoBean
    JwtDecoder jwtDecoder;

    @Test
    void allPracticeConfigurationEndpointsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/practice-config/court-positions"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
        mockMvc.perform(get("/api/practice-config/shot-types"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/practice-config/position-shot-rules"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void configurationEndpointsMapTheirResponseDtoFields() throws Exception {
        CourtPosition position = new CourtPosition();
        position.setId((short) 1);
        position.setPositionCode("FRONT_LEFT");
        position.setPositionName("Front left");
        position.setDisplayOrder((short) 2);
        when(courtPositionService.getAllPositions()).thenReturn(List.of(position));

        ShotType shotType = new ShotType();
        shotType.setId((short) 7);
        shotType.setShotName("Clear");
        shotType.setDescription("High deep shot");
        shotType.setActive(true);
        when(shotTypeService.getAllShotTypes()).thenReturn(List.of(shotType));

        PositionPairShotRule rule = new PositionPairShotRule();
        rule.setPlayerPositionId((short) 1);
        rule.setOpponentPositionId((short) 3);
        rule.setShotTypeId((short) 7);
        when(positionPairShotRuleService.getAllPositionPairShotRules()).thenReturn(List.of(rule));

        mockMvc.perform(get("/api/practice-config/court-positions").with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].positionCode").value("FRONT_LEFT"))
                .andExpect(jsonPath("$[0].positionName").value("Front left"))
                .andExpect(jsonPath("$[0].displayOrder").value(2));
        mockMvc.perform(get("/api/practice-config/shot-types").with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(7))
                .andExpect(jsonPath("$[0].shotName").value("Clear"))
                .andExpect(jsonPath("$[0].description").value("High deep shot"))
                .andExpect(jsonPath("$[0].active").value(true));
        mockMvc.perform(get("/api/practice-config/position-shot-rules").with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].playerPositionId").value(1))
                .andExpect(jsonPath("$[0].opponentPositionId").value(3))
                .andExpect(jsonPath("$[0].shotTypeId").value(7));
    }

    @Test
    void emptyConfigurationCatalogsReturnEmptyArrays() throws Exception {
        when(courtPositionService.getAllPositions()).thenReturn(List.of());
        when(shotTypeService.getAllShotTypes()).thenReturn(List.of());
        when(positionPairShotRuleService.getAllPositionPairShotRules()).thenReturn(List.of());

        mockMvc.perform(get("/api/practice-config/court-positions").with(jwt()))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
        mockMvc.perform(get("/api/practice-config/shot-types").with(jwt()))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
        mockMvc.perform(get("/api/practice-config/position-shot-rules").with(jwt()))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
    }
}
