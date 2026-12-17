package com.orderpilot.backend.ai;

import com.orderpilot.backend.dto.OrderResponse;
import com.orderpilot.backend.service.OrderService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class OrderTools {

    private final OrderService orderService;

    private String getCurrentUserEmail() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    @Tool(description = "Get a list of all orders placed by the currently logged-in user")
    public List<OrderResponse> getMyOrders() {
        String email = getCurrentUserEmail();
        log.info("AI Tool called: getMyOrders for user {}", email);
        return orderService.getUserOrders(email);
    }

    @Tool(description = "Get the status and details of a specific order by its order ID")
    public String getOrderStatus(@ToolParam(description = "The numeric ID of the order") Long orderId) {
        String email = getCurrentUserEmail();
        log.info("AI Tool called: getOrderStatus({}) for user {}", orderId, email);
        try {
            OrderResponse order = orderService.getOrderById(orderId, email);
            return String.format("Order #%d: %s (Qty: %d, Total: ₹%s) is currently %s.",
                    order.getId(), order.getProductName(), order.getQuantity(),
                    order.getTotalAmount(), order.getStatus());
        } catch (Exception e) {
            return "Error: " + e.getMessage();
        }
    }

    @Tool(description = "Cancel a specific order by its order ID if it has not been delivered yet")
    public String cancelOrder(@ToolParam(description = "The numeric ID of the order to cancel") Long orderId) {
        String email = getCurrentUserEmail();
        log.info("AI Tool called: cancelOrder({}) for user {}", orderId, email);
        try {
            OrderResponse order = orderService.cancelOrder(orderId, email);
            return String.format("Order #%d (%s) has been successfully CANCELLED.",
                    order.getId(), order.getProductName());
        } catch (Exception e) {
            return "Could not cancel order: " + e.getMessage();
        }
    }
}