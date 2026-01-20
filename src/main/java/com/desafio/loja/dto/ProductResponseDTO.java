package com.desafio.loja.dto;

import com.desafio.loja.model.Product;
import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;

@Schema(description = "Dados do produto para resposta")
public record ProductResponseDTO(
        Long id,
        String name,
        String description, // Adicionado
        String category,
        String brand,       // Adicionado (Marca)
        String model,       // Adicionado (Tecnologia/Modelo)
        String amperage,    // Adicionado (60Ah, etc)
        BigDecimal price,
        Integer stock,
        String image
) {
    public static ProductResponseDTO fromEntity(Product product) {
        return new ProductResponseDTO(
                product.getId(),
                product.getName(),
                product.getDescription(),
                product.getCategory(),
                product.getBrand(),
                product.getModel(),
                product.getAmperage(),
                product.getPrice(),
                product.getStock(),
                product.getImage()
        );
    }
}