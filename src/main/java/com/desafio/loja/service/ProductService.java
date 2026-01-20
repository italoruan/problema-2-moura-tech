package com.desafio.loja.service;

import com.desafio.loja.dto.ProductDTO;
import com.desafio.loja.exception.InvalidValueException;
import com.desafio.loja.exception.ResourceNotFoundException;
import com.desafio.loja.model.Product;
import com.desafio.loja.repository.ProductRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

/**
 * Serviço responsável pela gestão de produtos.
 */
@Service
public class ProductService {

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    // ===================== MÉTODOS DE LEITURA (MANTIDOS) =====================

    public Page<Product> findAll(Pageable pageable) {
        return productRepository.findAll(pageable);
    }

    public List<Product> findAll() {
        return productRepository.findAll();
    }

    public Product findById(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produto", id));
    }

    public Page<Product> findByName(String name, Pageable pageable) {
        return productRepository.findByNameContainingIgnoreCase(name, pageable);
    }

    public List<Product> findByName(String name) {
        return productRepository.findByNameContainingIgnoreCase(name);
    }

    // ===================== MÉTODOS DE ESCRITA (ATUALIZADOS PARA DTO) =====================

    /**
     * Persiste um novo produto a partir de um DTO.
     */
    @Transactional
    public Product save(ProductDTO dto) {
        Product product = new Product();
        updateProductFromDto(product, dto); // Converte DTO -> Entidade
        
        validateProduct(product); // Valida regras de negócio
        return productRepository.save(product);
    }

    /**
     * Atualiza um produto existente a partir de um DTO.
     */
    @Transactional
    public Product update(Long id, ProductDTO dto) {
        Product existingProduct = findById(id);
        
        updateProductFromDto(existingProduct, dto); // Atualiza os dados
        
        validateProduct(existingProduct); // Valida regras de negócio
        return productRepository.save(existingProduct);
    }

    @Transactional
    public void delete(Long id) {
        Product product = findById(id);
        productRepository.delete(product);
    }

    // ===================== MÉTODOS AUXILIARES =====================

    /**
     * Transfere os dados do DTO para a Entidade (Mapeamento).
     * É aqui que garantimos que Marca, Amperagem e Modelo sejam salvos.
     */
    private void updateProductFromDto(Product product, ProductDTO dto) {
        // Campos Padrão
        product.setName(dto.getName());
        product.setDescription(dto.getDescription()); // Agora salva descrição
        product.setPrice(dto.getPrice());
        product.setStock(dto.getStock());
        product.setImage(dto.getImage());
        product.setCategory(dto.getCategory());

        // Campos Específicos de Bateria (Novos)
        product.setBrand(dto.getBrand());
        product.setAmperage(dto.getAmperage());
        product.setModel(dto.getModel());
    }

    /**
     * Valida as regras de negócio do produto.
     */
    private void validateProduct(Product product) {
        if (product.getPrice() == null || product.getPrice().compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidValueException(
                    "O preço do produto deve ser maior que zero. Valor informado: " + product.getPrice());
        }

        if (product.getStock() != null && product.getStock() < 0) {
            throw new InvalidValueException(
                    "O estoque do produto não pode ser negativo. Valor informado: " + product.getStock());
        }
    }
}