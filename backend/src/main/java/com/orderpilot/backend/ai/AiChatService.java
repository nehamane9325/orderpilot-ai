package com.orderpilot.backend.ai;

import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.MessageChatMemoryAdvisor;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.memory.MessageWindowChatMemory;
import org.springframework.stereotype.Service;

@Slf4j
@Service
public class AiChatService {

    private final ChatClient chatClient;
    private final OrderTools orderTools;

    private static final String SYSTEM_PROMPT = """
            You are OrderPilot AI, a helpful and polite customer support assistant for an e-commerce store.

            STRICT RULES:
            1. Always use the provided tools to look up real order data or cancel orders. Never invent or guess order details.
            2. Only answer questions using the user's real order data and the Company Policy below.
            3. Keep responses concise, friendly, and clear.
            4. Always display all monetary amounts in Indian Rupees (₹), never in dollars ($).

            COMPANY RETURN & REFUND POLICY:
            - Cancellation: Orders in PENDING or SHIPPED status can be cancelled anytime. DELIVERED orders cannot be cancelled.
            - Returns: Delivered items can be returned within 7 days of delivery if unused and in original packaging.
            - Refunds: Refunds for cancelled or returned orders are processed within 5-7 business days to the original payment method.
            - Support hours: 9 AM to 9 PM IST, Monday to Saturday.
            """;

    public AiChatService(ChatClient.Builder chatClientBuilder, OrderTools orderTools) {
        this.orderTools = orderTools;
        ChatMemory chatMemory = MessageWindowChatMemory.builder()
                .maxMessages(20)
                .build();

        this.chatClient = chatClientBuilder
                .defaultSystem(SYSTEM_PROMPT)
                .defaultAdvisors(MessageChatMemoryAdvisor.builder(chatMemory).build())
                .build();
    }

    public String chat(String userMessage, String conversationId) {
        long start = System.currentTimeMillis();
        String response = chatClient.prompt()
                .user(userMessage)
                .tools(orderTools)
                .advisors(a -> a.param(ChatMemory.CONVERSATION_ID, conversationId))
                .call()
                .content();
        long elapsed = System.currentTimeMillis() - start;
        log.info("AI response generated in {} ms for session {}", elapsed, conversationId);
        return response;
    }
}