package com.desafio.loja.repository;

import com.desafio.loja.model.Order;
import com.desafio.loja.model.OrderStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    // ADICIONADO "user" para evitar o erro de carregamento da lista
    @EntityGraph(attributePaths = { "items", "items.product", "user" })
    @Query("SELECT o FROM Order o ORDER BY o.createdAt DESC")
    List<Order> findAllWithItems();

    @EntityGraph(attributePaths = { "items", "items.product", "user" })
    Optional<Order> findWithItemsById(Long id);

    @EntityGraph(attributePaths = { "items", "items.product" })
    List<Order> findByStatus(OrderStatus status);
}