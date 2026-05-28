import express from 'express';
import cors from 'cors';
import axios from 'axios';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Middlewares globais
app.use(cors());
app.use(express.json());

// Servindo a pasta atual como arquivos estáticos do Frontend
app.use(express.static(__dirname));

// ==========================================
// 1) SEGURANÇA (Auth) - Middleware de Exemplo
// ==========================================
const authMiddleware = (req, res, next) => {
    const token = req.headers['authorization'];
    // Em um sistema real, validaríamos um JWT. Aqui apenas conferimos um token estático para fins de demonstração.
    if (!token || token !== 'Bearer token-super-seguro-123') {
        return res.status(401).json({ erro: 'Acesso Não Autorizado. Token ausente ou inválido.' });
    }
    next();
};

// ==========================================
// 2) INTEGRIDADE (Validação) - Middleware de CEP
// ==========================================
const validarCep = (req, res, next) => {
    const { cep } = req.params;
    // Removendo traços caso existam
    const cepLimpo = cep.replace(/\D/g, '');
    
    // Verificando se restaram exatamente 8 dígitos numéricos
    const cepRegex = /^[0-9]{8}$/;
    if (!cepRegex.test(cepLimpo)) {
        return res.status(400).json({ erro: 'Formato de CEP inválido. Deve conter 8 dígitos numéricos.' });
    }
    
    // Passamos o CEP limpo para o request para a próxima camada
    req.cepLimpo = cepLimpo;
    next();
};

// ==========================================
// 3) ASSINCRONISMO E API EXTERNA
// ==========================================
app.get('/api/cep/:cep', authMiddleware, validarCep, async (req, res) => {
    try {
        // Usando o CEP limpo na validação
        const cep = req.cepLimpo;
        
        // Chamada Assíncrona para API Real usando async/await
        const response = await axios.get(`https://viacep.com.br/ws/${cep}/json/`);
        
        // A API do ViaCEP retorna HTTP 200 mesmo quando o CEP não existe, 
        // mas envia um JSON { "erro": true }
        if (response.data.erro) {
            return res.status(404).json({ erro: 'CEP não encontrado na base de dados.' });
        }

        // Retornando os dados formatados
        res.status(200).json(response.data);
    } catch (error) {
        console.error('Erro ao consultar ViaCEP:', error.message);
        res.status(500).json({ erro: 'Erro interno ao consultar API externa.' });
    }
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando na porta ${PORT}`);
    console.log(`🌐 Acesse o sistema em: http://localhost:${PORT}`);
});
