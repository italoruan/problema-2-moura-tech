package com.desafio.loja.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data // O Lombok cria os Getters e Setters automáticos (necessário para o Service)
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Dados do produto para criação/atualização")
public class ProductDTO {

    @Schema(description = "Nome do produto", example = "Bateria Moura 60Ah")
    @NotBlank(message = "O nome do produto é obrigatório")
    private String name;

    @Schema(description = "Categoria do produto", example = "Baterias")
    @NotBlank(message = "A categoria é obrigatória")
    private String category;

    // --- NOVO: Descrição detalhada ---
    @Schema(description = "Descrição detalhada", example = "Bateria livre de manutenção...")
    private String description;

    @Schema(description = "Preço do produto", example = "459.90")
    @NotNull(message = "O preço é obrigatório")
    @DecimalMin(value = "0.01", message = "O preço deve ser maior que zero")
    private BigDecimal price;

    @Schema(description = "Quantidade em estoque", example = "20")
    @NotNull(message = "O estoque é obrigatório")
    @Min(value = 0, message = "O estoque não pode ser negativo")
    private Integer stock;

    @Schema(description = "Imagem do produto (URL ou Base64)", example = "https://...")
    private String image;

    // --- NOVOS CAMPOS PARA O FILTRO DO ADMIN ---

    @Schema(description = "Marca do produto", example = "Moura")
    private String brand;

    @Schema(description = "Amperagem (exclusivo baterias)", example = "60Ah")
    private String amperage;

    @Schema(description = "Modelo técnico", example = "M60GD")
    private String model;
}