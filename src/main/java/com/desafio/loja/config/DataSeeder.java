package com.desafio.loja.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import com.desafio.loja.model.User;
import com.desafio.loja.repository.UserRepository;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner initDatabase(UserRepository userRepository) {
        return args -> {
            // 1. Cria o ADMIN se não existir
            if (userRepository.findByEmail("admin@moura.com").isEmpty()) {
                User admin = new User();
                admin.setName("Marcelo");
                admin.setEmail("admin@moura.com");
                admin.setPassword("admin123"); // Senha simples para o teste
                admin.setRole("ADMIN");
                userRepository.save(admin);
                System.out.println("✅ Usuário ADMIN criado: admin@moura.com / admin123");
            }

            // 2. Cria um CLIENTE de exemplo
            if (userRepository.findByEmail("cliente@gmail.com").isEmpty()) {
                User client = new User();
                client.setName("João Pedro");
                client.setEmail("cliente@gmail.com");
                client.setPassword("123456");
                client.setRole("CLIENT"); 
                userRepository.save(client);
                System.out.println("✅ Usuário CLIENTE criado: cliente@gmail.com / 123456");
            }
        };
    }
}