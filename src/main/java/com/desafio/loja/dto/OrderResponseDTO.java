package com.desafio.loja.dto;

import com.desafio.loja.model.Order;
import com.desafio.loja.model.OrderStatus;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

public record OrderResponseDTO(
    Long id,
    String userName,
    String userCpf,
    String phone,
    String address,
    String paymentMethod,
    List<OrderItemDTO> items,
    BigDecimal total,
    LocalDateTime createdAt,
    OrderStatus status
) {
    public static OrderResponseDTO fromEntity(Order order) {
        List<OrderItemDTO> itemDTOs = order.getItems().stream()
            .map(item -> new OrderItemDTO(
                item.getProduct().getId(),
                item.getProduct().getName(),
                item.getProduct().getCategory(),
                item.getProduct().getAmperage(),     
                item.getProduct().getModel(),
                item.getQuantity(),
                item.getUnitPrice(), // ou item.getPrice() dependendo da sua entidade
                item.getSubtotal()))
            .collect(Collectors.toList());

        // --- CORREÇÃO DO NOME ---
        // 1. Tenta pegar o nome gravado no pedido (clientName)
        // 2. Se não tiver, tenta pegar do usuário vinculado (user.getName())
        // 3. Se tudo falhar, usa "Cliente"
        String finalName = "Cliente";
        
        if (order.getClientName() != null && !order.getClientName().isEmpty()) {
            finalName = order.getClientName();
        } else if (order.getUser() != null) {
            finalName = order.getUser().getName();
        }

        return new OrderResponseDTO(
            order.getId(),
            finalName, // <--- Aqui usamos a variável corrigida
            order.getCustomerCpf(), 
            order.getCustomerPhone(),
            order.getAddress(),
            order.getPaymentMethod(),
            itemDTOs,
            order.getTotal(),
            order.getCreatedAt(),
            order.getStatus()
        );
    }
}