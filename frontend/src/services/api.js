import axios from 'axios';

/**
 * Configuração do cliente HTTP Axios.
 * * PROPÓSITO:
 * - Centralizar a configuração de chamadas HTTP
 * - Definir URL base da API
 * - Configurar headers padrão
 * - Interceptar erros e padronizar respostas
 */
const api = axios.create({
    // AJUSTE: Forçamos o localhost:8080 para garantir que o React ache o Java
    baseURL: 'http://localhost:8080/api',

    // Headers padrão para todas as requisições
    headers: {
        'Content-Type': 'application/json',
    },

    // Timeout de 10 segundos
    timeout: 10000,
});

/**
 * INTERCEPTOR DE RESPOSTA
 * * COMO FUNCIONA:
 * - Intercepta TODAS as respostas HTTP antes de chegarem ao código
 * - Respostas de sucesso (2xx): passa direto
 * - Respostas de erro (4xx, 5xx): transforma em objeto de erro padronizado
 */
api.interceptors.response.use(
    // Sucesso: retorna a resposta sem modificação
    (response) => response,

    // Erro: transforma em objeto padronizado
    (error) => {
        /**
         * Extrai informações do erro da resposta do backend.
         */
        const data = error.response?.data;

        // Se o erro for de conexão (sem resposta do servidor)
        if (!error.response) {
            return Promise.reject({
                message: 'Não foi possível conectar ao servidor Java. Verifique se o backend está rodando na porta 8080.',
                status: 503
            });
        }

        // Mensagem amigável (usa a do backend ou fallback)
        const message = data?.message || data || 'Erro ao processar requisição';

        // Lista de erros de validação (se houver)
        const validationErrors = data?.validationErrors || [];

        // Status HTTP
        const status = error.response?.status;

        // Retorna erro padronizado para os componentes
        return Promise.reject({
            message,
            validationErrors,
            status,
            originalError: error,
        });
    }
);

export default api;