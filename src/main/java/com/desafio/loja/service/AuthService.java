package com.desafio.loja.service;

import com.desafio.loja.dto.LoginDTO;
import com.desafio.loja.model.User;
import com.desafio.loja.repository.UserRepository;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository userRepository;

    public AuthService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public User authenticate(LoginDTO dto) {
        // Busca pelo e-mail que o usuário digitou no React
        User user = userRepository.findByEmail(dto.email())
            .orElseThrow(() -> new RuntimeException("E-mail não encontrado"));

        if (!user.getPassword().equals(dto.password())) {
            throw new RuntimeException("Senha incorreta");
        }

        return user;
    }
}