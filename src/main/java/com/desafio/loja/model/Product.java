package com.desafio.loja.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * Entidade Product - Representa um produto da loja (Baterias).
 */
@Entity
@Table(name = "products", indexes = {
        @Index(name = "idx_product_name", columnList = "name")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "O nome do produto é obrigatório")
    @Column(nullable = false)
    private String name;

    // --- ADICIONADO: Descrição detalhada (TEXT para textos longos) ---
    @Column(columnDefinition = "TEXT")
    private String description;

    @NotNull(message = "O preço é obrigatório")
    @DecimalMin(value = "0.01", message = "O preço deve ser maior que zero")
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @NotNull(message = "O estoque é obrigatório")
    @Min(value = 0, message = "O estoque não pode ser negativo")
    @Column(nullable = false)
    private Integer stock;

    /**
     * Imagem do produto em formato Base64 ou URL.
     */
    @Column(columnDefinition = "TEXT")
    private String image;

    private String category;

    // --- NOVOS CAMPOS ESPECÍFICOS DE BATERIA (ESSENCIAIS PARA OS FILTROS) ---

    @Column(length = 50)
    private String brand;    // Marca (Ex: Moura, Zetta)

    @Column(length = 20)
    private String amperage; // Amperagem (Ex: 60Ah, 50Ah)

    @Column(length = 50)
    private String model;    // Modelo Técnico (Ex: M60GD, Ventilada)
}