package com.orderpilot.backend.controller;

import com.orderpilot.backend.ai.AiChatService;
import com.orderpilot.backend.dto.ChatRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {

    private final AiChatService aiChatService;

    @PostMapping
    public ResponseEntity<?> chat(@Valid @RequestBody ChatRequest request, Authentication auth) {
        String userEmail = auth.getName();
        String reply = aiChatService.chat(request.getMessage(), userEmail);
        return ResponseEntity.ok(Map.of("reply", reply));
    }
}