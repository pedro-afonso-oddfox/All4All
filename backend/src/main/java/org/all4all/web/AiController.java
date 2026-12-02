package org.all4all.web;

import org.all4all.dto.NewsDtos.CrisisBriefRequest;
import org.all4all.dto.NewsDtos.CrisisBriefResponse;
import org.all4all.dto.NewsDtos.CrisisBriefSummary;
import org.all4all.dto.NewsDtos.HelpRequestBriefRequest;
import org.all4all.dto.NewsDtos.HelpRequestBriefResponse;
import org.all4all.dto.NewsDtos.HelpRequestBriefSummary;
import org.all4all.service.AiCrisisAnalyzerService;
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
