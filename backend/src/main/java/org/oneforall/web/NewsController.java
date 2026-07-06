package org.oneforall.web;

import org.oneforall.dto.NewsDtos.NewsEvent;
import org.oneforall.service.NewsService;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;

/**
 * Real-time crisis news feed.
 *
 * GET /api/news/stream  — SSE stream; push each new crisis event as it is detected.
 *                         Subscribe from the browser: new EventSource('/api/news/stream')
 *                         Events are named "crisis" and carry a JSON NewsEvent payload.
 *
 * GET /api/news/events  — REST snapshot of the last 50 detected events (no auth required).
 */
@RestController
@RequestMapping("/api/news")
public class NewsController {

    private final NewsService newsService;

    public NewsController(NewsService newsService) {
        this.newsService = newsService;
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream() {
        return newsService.subscribe();
    }

    @GetMapping("/events")
    public List<NewsEvent> recentEvents() {
        return newsService.getRecentEvents();
    }
}
