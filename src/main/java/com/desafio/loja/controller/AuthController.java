package com.desafio.loja.controller;

import com.desafio.loja.dto.LoginDTO;
import com.desafio.loja.model.User;
import com.desafio.loja.repository.UserRepository; // Importante adicionar o Repository
import com.desafio.loja.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    private final AuthService authService;
    private final UserRepository userRepository; // Adicionado para salvar novos usuários

    public AuthController(AuthService authService, UserRepository userRepository) {
        this.authService = authService;
        this.userRepository = userRepository;
    }

    // ROTA DE LOGIN (Já estava funcionando)
    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginDTO loginDTO) {
        try {
            User user = authService.authenticate(loginDTO);
            
            return ResponseEntity.ok(Map.of(
                "id", user.getId(),
                "name", user.getName(),
                "role", user.getRole(),
                "email", user.getEmail()
            ));
        } catch (RuntimeException e) {
            return ResponseEntity.status(401).body(e.getMessage());
        }
    }

    // ROTA DE REGISTRO (ADICIONE ESTA PARTE PARA SUMIR O ERRO)
    @PostMapping("/register")
    public ResponseEntity<User> register(@RequestBody User novoUsuario) {
        // Salva o usuário (Adm ou Cliente) direto no banco
        User usuarioSalvo = userRepository.save(novoUsuario);
        return ResponseEntity.ok(usuarioSalvo);
    }
}