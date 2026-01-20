package com.desafio.loja.dto;

import java.math.BigDecimal;

public record OrderItemDTO(
    Long productId,
    String name,
    String category,    // Adicionado
    String amperage,    // Adicionado
    String technology,  // Adicionado
    Integer quantity,
    BigDecimal unitPrice, // Alterado de price para unitPrice para padronizar
    BigDecimal subtotal
) {}