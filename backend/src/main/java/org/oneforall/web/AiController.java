package org.oneforall.web;

import org.oneforall.dto.NewsDtos.CrisisBriefRequest;
import org.oneforall.dto.NewsDtos.CrisisBriefResponse;
import org.oneforall.dto.NewsDtos.CrisisBriefSummary;
import org.oneforall.dto.NewsDtos.HelpRequestBriefRequest;
import org.oneforall.dto.NewsDtos.HelpRequestBriefResponse;
import org.oneforall.dto.NewsDtos.HelpRequestBriefSummary;
import org.oneforall.service.AiCrisisAnalyzerService;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final AiCrisisAnalyzerService aiService;

    public AiController(AiCrisisAnalyzerService aiService) {
        this.aiService = aiService;
    }

    @PostMapping("/crisis-brief")
    public CrisisBriefResponse crisisBrief(@RequestBody CrisisBriefRequest req) {
        return aiService.generateBrief(req);
    }

    @PostMapping("/crisis-brief-summary")
    public CrisisBriefSummary crisisBriefSummary(@RequestBody CrisisBriefRequest req) {
        return aiService.generateBriefSummary(req);
    }

    @PostMapping("/help-request-brief")
    public HelpRequestBriefResponse helpRequestBrief(@RequestBody HelpRequestBriefRequest req) {
        return aiService.generateHelpRequestBrief(req);
    }

    @PostMapping("/help-request-brief-summary")
    public HelpRequestBriefSummary helpRequestBriefSummary(@RequestBody HelpRequestBriefRequest req) {
        return aiService.generateHelpRequestBriefSummary(req);
    }
}
