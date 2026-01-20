package com.desafio.loja.service;

import com.desafio.loja.dto.CartItemDTO;
import com.desafio.loja.dto.CheckoutRequestDTO;
import com.desafio.loja.exception.BusinessException;
import com.desafio.loja.exception.InsufficientStockException;
import com.desafio.loja.exception.ResourceNotFoundException;
import com.desafio.loja.model.Order;
import com.desafio.loja.model.OrderItem;
import com.desafio.loja.model.OrderStatus;
import com.desafio.loja.model.Product;
import com.desafio.loja.repository.OrderRepository;
import com.desafio.loja.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

/**
 * Serviço responsável pela gestão de pedidos e operações de checkout.
 */
@Service
public class OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;

    public OrderService(OrderRepository orderRepository, ProductRepository productRepository) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
    }

    public List<Order> findAll() {
        return orderRepository.findAllWithItems();
    }

    public Order findById(Long id) {
        return orderRepository.findWithItemsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido", id));
    }

    public List<Order> findByStatus(OrderStatus status) {
        return orderRepository.findByStatus(status);
    }

    /**
     * Realiza o checkout do carrinho de compras.
     */
    @Transactional
    public Order checkout(CheckoutRequestDTO request) {
        List<CartItemDTO> cartItems = request.items();
        log.info("Iniciando checkout com {} itens", cartItems != null ? cartItems.size() : 0);

        if (cartItems == null || cartItems.isEmpty()) {
            throw new BusinessException("O carrinho não pode estar vazio para realizar o checkout");
        }

        Order order = new Order();
        
        // --- CORREÇÃO AQUI: SALVANDO O NOME DO CLIENTE ---
        order.setClientName(request.clientName()); 
        // -------------------------------------------------

        order.setCustomerCpf(request.cpf());
        order.setCustomerPhone(request.phone());
        order.setAddress(request.address());
        order.setPaymentMethod(request.paymentMethod());

        // Processa cada item
        for (CartItemDTO cartItem : cartItems) {
            processCartItem(order, cartItem);
        }

        order.setStatus(OrderStatus.CONFIRMED);
        
        // Garante que o total seja persistido corretamente
        BigDecimal totalCalculado = order.getItems().stream()
            .map(OrderItem::getSubtotal)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        order.setTotal(totalCalculado);

        Order savedOrder = orderRepository.save(order);

        log.info("Checkout concluído. Pedido #{} - Cliente: {} - Total: R$ {}",
                savedOrder.getId(), savedOrder.getClientName(), savedOrder.getTotal());

        return savedOrder;
    }

    private void processCartItem(Order order, CartItemDTO cartItem) {
        Product product = productRepository.findById(cartItem.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Produto", cartItem.productId()));

        int requested = cartItem.quantity();
        int available = product.getStock();

        if (available < requested) {
            log.warn("Estoque insuficiente: {} (solicitado: {}, disponível: {})",
                    product.getName(), requested, available);
            throw new InsufficientStockException(product.getName(), requested, available);
        }

        product.setStock(available - requested);
        productRepository.save(product);

        OrderItem orderItem = new OrderItem();
        orderItem.setProduct(product);
        orderItem.setQuantity(requested);
        orderItem.setUnitPrice(product.getPrice());
        orderItem.setSubtotal(product.getPrice().multiply(BigDecimal.valueOf(requested)));

        order.addItem(orderItem);
    }

    @Transactional
    public Order cancelOrder(Long orderId) {
        Order order = findById(orderId);

        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new BusinessException("O pedido já está cancelado");
        }

        for (OrderItem item : order.getItems()) {
            Product product = item.getProduct();
            product.setStock(product.getStock() + item.getQuantity());
            productRepository.save(product);
        }

        order.setStatus(OrderStatus.CANCELLED);
        log.info("Pedido #{} cancelado com sucesso", orderId);

        return orderRepository.save(order);
    }
}