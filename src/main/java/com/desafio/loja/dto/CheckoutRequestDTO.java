package com.desafio.loja.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.List;

public record CheckoutRequestDTO(
    // CORREÇÃO: Usamos CartItemDTO, pois o OrderItemRequestDTO foi deletado
    List<CartItemDTO> items, 
    
    @NotBlank(message = "Nome do cliente é obrigatório")
    String clientName,

    String cpf,
    String phone,
    String address,
    String paymentMethod
) {}