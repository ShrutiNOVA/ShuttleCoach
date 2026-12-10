package com.badminton.backend.controller;

import com.badminton.backend.dto.response.CourtPositionResponse;
import com.badminton.backend.dto.response.PositionPairShotRuleResponse;
import com.badminton.backend.dto.response.ShotTypeResponse;
import com.badminton.backend.service.CourtPositionService;
import com.badminton.backend.service.PositionPairShotRuleService;
import com.badminton.backend.service.ShotTypeService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/practice-config")
public class PracticeConfigController {
    private final CourtPositionService courtPositionService;
    private final ShotTypeService shotTypeService;
    private final PositionPairShotRuleService positionPairShotRuleService;

    public PracticeConfigController(CourtPositionService courtPositionService,
                                    ShotTypeService shotTypeService,
                                    PositionPairShotRuleService positionPairShotRuleService) {
        this.courtPositionService = courtPositionService;
        this.shotTypeService = shotTypeService;
        this.positionPairShotRuleService = positionPairShotRuleService;
    }

    @GetMapping("/court-positions")
    public List<CourtPositionResponse> getCourtPositions() {
        return courtPositionService.getAllPositions().stream()
                .map(p -> new CourtPositionResponse(p.getId(), p.getPositionCode(), p.getPositionName(), p.getDisplayOrder()))
                .toList();
    }

    @GetMapping("/shot-types")
    public List<ShotTypeResponse> getShotTypes() {
        return shotTypeService.getAllShotTypes().stream()
                .map(s -> new ShotTypeResponse(s.getId(), s.getShotName(), s.getDescription(), s.getActive()))
                .toList();
    }

    @GetMapping("/position-shot-rules")
    public List<PositionPairShotRuleResponse> getPositionShotRules() {
        return positionPairShotRuleService.getAllPositionPairShotRules().stream()
                .map(r -> new PositionPairShotRuleResponse(r.getPlayerPositionId(),
                        r.getOpponentPositionId(), r.getShotTypeId()))
                .toList();
    }
}
