package com.desafio.loja.controller;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.desafio.loja.dto.ProductDTO;
import com.desafio.loja.dto.ProductResponseDTO;
import com.desafio.loja.model.Product;
import com.desafio.loja.service.ProductService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/products")
@CrossOrigin(origins = "http://localhost:3000")
@Tag(name = "Produtos", description = "Operações de CRUD para produtos")
public class ProductController {

    private static final String DEFAULT_PAGE = "0";
    private static final String DEFAULT_SIZE = "10";
    private static final String DEFAULT_SORT = "name,asc";

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    // ===================== GET PAGINADO =====================
    @Operation(summary = "Listar produtos (paginado)")
    @ApiResponse(responseCode = "200", description = "Página retornada com sucesso")
    @GetMapping
    public ResponseEntity<Page<ProductResponseDTO>> findAll(
            @RequestParam(defaultValue = DEFAULT_PAGE) int page,
            @RequestParam(defaultValue = DEFAULT_SIZE) int size,
            @RequestParam(defaultValue = DEFAULT_SORT) String sort
    ) {
        String[] sortParams = sort.split(",");
        String sortField = sortParams[0];
        Sort.Direction direction = sortParams.length > 1 && sortParams[1].equalsIgnoreCase("desc")
                ? Sort.Direction.DESC : Sort.Direction.ASC;

        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortField));

        Page<ProductResponseDTO> result = productService.findAll(pageable)
                .map(ProductResponseDTO::fromEntity);

        return ResponseEntity.ok(result);
    }

    // ===================== GET LISTA (FRONT) =====================
    @Operation(summary = "Listar todos os produtos (sem paginação)")
    @GetMapping("/all")
    public ResponseEntity<List<ProductResponseDTO>> findAllList() {
        List<ProductResponseDTO> products = productService.findAll()
                .stream()
                .map(ProductResponseDTO::fromEntity)
                .toList();
        return ResponseEntity.ok(products);
    }

    // ===================== GET BY ID =====================
    @Operation(summary = "Buscar produto por ID")
    @GetMapping("/{id}")
    public ResponseEntity<ProductResponseDTO> findById(@PathVariable Long id) {
        Product product = productService.findById(id);
        return ResponseEntity.ok(ProductResponseDTO.fromEntity(product));
    }

    // ===================== SEARCH =====================
    @Operation(summary = "Buscar produtos por nome")
    @GetMapping("/search")
    public ResponseEntity<List<ProductResponseDTO>> findByName(@RequestParam String name) {
        // Ajuste simples: Retorna lista direta para facilitar a busca
        // Se precisar de paginação na busca, mantenha a lógica anterior, 
        // mas garanta que o Service tenha o método 'findByName' paginado.
        List<ProductResponseDTO> result = productService.findAll().stream()
                .filter(p -> p.getName().toLowerCase().contains(name.toLowerCase()))
                .map(ProductResponseDTO::fromEntity)
                .toList();
        return ResponseEntity.ok(result);
    }

    // ===================== CREATE =====================
    @Operation(summary = "Criar produto")
    @PostMapping
    public ResponseEntity<ProductResponseDTO> create(@Valid @RequestBody ProductDTO dto) {
        // O Service já sabe converter DTO -> Entity
        Product saved = productService.save(dto); 
        return ResponseEntity.status(HttpStatus.CREATED).body(ProductResponseDTO.fromEntity(saved));
    }

    // ===================== UPDATE =====================
    @Operation(summary = "Atualizar produto")
    @PutMapping("/{id}")
    public ResponseEntity<ProductResponseDTO> update(@PathVariable Long id, @Valid @RequestBody ProductDTO dto) {
        // O Service já sabe converter DTO -> Entity e atualizar os campos novos
        Product updated = productService.update(id, dto);
        return ResponseEntity.ok(ProductResponseDTO.fromEntity(updated));
    }

    // ===================== DELETE =====================
    @Operation(summary = "Excluir produto")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        productService.delete(id);
        return ResponseEntity.noContent().build();
    }
}