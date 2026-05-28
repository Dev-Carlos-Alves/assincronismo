# Trabalho: Assincronismo e Consumo de APIs Externas
## Projeto Busca CEP Cloud

**Disciplina:** Assincronismo em JavaScript  
**Projeto:** Busca CEP Cloud (PWA)  
**Autor:** [Seu nome]  
**Data:** Maio/2026

---

## 1. Introdução

O **Busca CEP Cloud** é uma aplicação web progressiva (PWA) que consulta endereços brasileiros a partir do CEP ou do nome da rua. Para isso, o sistema se comunica com **APIs externas** — serviços na internet que retornam dados em formato JSON.

Como essas consultas dependem de rede e podem demorar, o projeto utiliza **programação assíncrona** em JavaScript. O objetivo é manter a interface responsiva enquanto o navegador e o servidor aguardam as respostas, sem travar a tela do usuário.

**APIs externas utilizadas:**

| API | Endereço | Finalidade |
|-----|----------|------------|
| ViaCEP | `https://viacep.com.br/ws/` | Consulta de CEP e endereços por rua |
| IBGE | `https://servicodados.ibge.gov.br/api/v1/localidades/` | Lista de estados (UFs) e municípios |

**Tecnologias de assincronismo abordadas:**

- Promises (Promessas)
- Fetch API
- Async/Await
- Axios

---

## 2. Como executar o projeto

### Pré-requisitos

- Node.js instalado (versão 18 ou superior)
- Navegador moderno (Chrome, Firefox ou Edge)

### Passo a passo

```bash
# 1. Entrar na pasta do projeto
cd busca-cep-cloud

# 2. Instalar dependências (apenas na primeira vez)
npm install

# 3. Iniciar o servidor
npm start
```

Acesse no navegador: **http://localhost:3000**

> **Atenção:** Não abra o arquivo `index.html` diretamente no navegador. A busca por CEP depende do servidor Express (`server.js`), que expõe a rota `/api/cep/:cep`.

### Demonstração sugerida na apresentação

1. Na aba **CEP**, digite `01310-100` e clique em **Buscar** — os campos de cidade, bairro, estado e DDD são preenchidos automaticamente.
2. Na aba **RUA**, selecione uma UF e uma cidade, digite parte do nome de uma rua e clique em **Buscar**.
3. Na aba **LOG**, visualize o histórico das operações realizadas.

---

## 3. O que é assincronismo?

Em JavaScript, o código normalmente executa **linha por linha** (execução síncrona). Porém, operações como requisições HTTP demoram — o programa não pode simplesmente parar e esperar, senão a interface congelaria.

O **assincronismo** permite iniciar uma operação demorada e continuar executando outras tarefas. Quando o resultado chega, uma função de callback (ou uma Promise resolvida) processa os dados.

```
Usuário clica "Buscar"
        │
        ▼
  Requisição enviada ──────────► API externa (ViaCEP / IBGE)
        │                              │
        │ (interface continua            │ (processamento
        │  responsiva)                   │  no servidor)
        │                              │
        ◄──────── Resposta JSON ◄──────┘
        │
        ▼
  Campos preenchidos na tela
```

---

## 4. Promises (Promessas)

Uma **Promise** é um objeto que representa o resultado futuro de uma operação assíncrona. Ela possui três estados:

| Estado | Significado |
|--------|-------------|
| `pending` | Aguardando conclusão |
| `fulfilled` | Concluída com sucesso |
| `rejected` | Concluída com erro |

Para tratar o resultado, usamos:

- `.then(dados => ...)` — executado quando dá certo
- `.catch(erro => ...)` — executado quando dá erro

### Exemplo no projeto — busca de ruas (`js/script.js`)

A função `mostrarRua()` usa **Fetch** encadeado com `.then()` e `.catch()`:

```javascript
fetch(url)
    .then((res) => {
        return res.json()
    })
    .then((ruas) => {
        // Monta a lista de ruas na tela
    })
    .catch((error) => {
        // Exibe mensagem de erro
    })
```

Aqui, `fetch(url)` retorna uma Promise. O primeiro `.then()` converte a resposta em JSON (também assíncrono). O segundo `.then()` recebe os dados e atualiza a interface. O `.catch()` captura qualquer falha na cadeia.

### Exemplo no projeto — carregamento de UFs (`js/script.js`)

A função `buscarUFs()` usa **Axios** com Promises:

```javascript
axios.get(url)
    .then((ufs) => {
        // Preenche o select de estados
    })
    .catch((error) => {
        // Registra erro no log
    })
```

---

## 5. Fetch API

O **Fetch** é a API nativa dos navegadores para fazer requisições HTTP. Retorna uma Promise e não bloqueia a thread principal.

### Exemplo no projeto — busca de CEP (`js/script.js`)

A função `mostrar()` usa Fetch com **async/await** (detalhado na seção seguinte) para chamar a API interna do Express:

```javascript
const res = await fetch(`/api/cep/${cep}`, {
    method: 'GET',
    headers: {
        'Authorization': 'Bearer token-super-seguro-123'
    }
});

const dados = await res.json();
```

**Observação importante:** o frontend **não acessa o ViaCEP diretamente** na busca por CEP. Ele chama a rota `/api/cep/:cep` do backend, que valida o CEP, verifica autenticação e só então consulta a API externa. Isso demonstra uma arquitetura em camadas.

---

## 6. Async/Await

**Async/await** é uma sintaxe moderna construída sobre Promises. Torna o código assíncrono mais legível, parecido com código síncrono.

| Palavra-chave | Função |
|---------------|--------|
| `async` | Declara que a função retorna uma Promise |
| `await` | Pausa a execução da função até a Promise ser resolvida |
| `try/catch` | Trata erros de forma similar ao código síncrono |

### Exemplo no frontend — busca de CEP (`js/script.js`)

```javascript
async function mostrar() {
    const cep = document.getElementById("cep").value;
    const url = `/api/cep/${cep}`;

    try {
        const res = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': 'Bearer token-super-seguro-123'
            }
        });

        const dados = await res.json();

        if (!res.ok) {
            throw new Error(dados.erro || 'Erro desconhecido');
        }

        document.getElementById("cidade").value = dados.localidade;
        document.getElementById("bairro").value = dados.bairro;
        document.getElementById("ddd").value = dados.ddd;
        document.getElementById("estado").value = dados.uf;
    } catch (error) {
        console.error('Erro ao buscar CEP:', error);
    }
}
```

### Exemplo no backend — consulta ao ViaCEP (`server.js`)

```javascript
app.get('/api/cep/:cep', authMiddleware, validarCep, async (req, res) => {
    try {
        const cep = req.cepLimpo;

        const response = await axios.get(
            `https://viacep.com.br/ws/${cep}/json/`
        );

        if (response.data.erro) {
            return res.status(404).json({ erro: 'CEP não encontrado.' });
        }

        res.status(200).json(response.data);
    } catch (error) {
        res.status(500).json({ erro: 'Erro interno ao consultar API externa.' });
    }
});
```

O `await axios.get(...)` suspende apenas a execução **dentro dessa rota**, sem bloquear o servidor inteiro. Outras requisições continuam sendo atendidas normalmente.

---

## 7. Axios

O **Axios** é uma biblioteca HTTP popular para Node.js e navegadores. Internamente utiliza Promises, mas oferece vantagens em relação ao Fetch:

- Converte JSON automaticamente (`response.data`)
- Trata erros HTTP (status 4xx/5xx) como exceções
- Funciona tanto no backend (Node.js) quanto no frontend (via CDN)

### Onde o Axios é usado no projeto

| Arquivo | Função | Destino |
|---------|--------|---------|
| `server.js` | Rota `GET /api/cep/:cep` | ViaCEP (com async/await) |
| `js/script.js` | `buscarUFs()` | IBGE — lista de estados (com `.then()`) |

---

## 8. Arquitetura do fluxo assíncrono

```
┌──────────────────────────────────────────────────────────────┐
│                     BUSCA CEP CLOUD                          │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  FRONTEND (script.js)              BACKEND (server.js)       │
│  ─────────────────────             ──────────────────        │
│                                                              │
│  mostrar()                         GET /api/cep/:cep         │
│  Fetch + async/await  ──────────►  Axios + async/await       │
│                                    authMiddleware            │
│                                    validarCep                │
│                                           │                  │
│                                           ▼                  │
│                                    ViaCEP (API externa)      │
│                                                              │
│  mostrarRua()                                                │
│  Fetch + .then()  ──────────────────────────────────────►   │
│                                           ViaCEP             │
│                                                              │
│  buscarUFs()                                                 │
│  Axios + .then()  ──────────────────────────────────────►   │
│                                           IBGE               │
│                                                              │
│  buscarCidades()                                             │
│  jQuery $.get     ──────────────────────────────────────►   │
│                                           IBGE               │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### Fluxo detalhado — busca por CEP

1. Usuário digita o CEP e clica em **Buscar**.
2. `mostrar()` (async) envia `fetch` para `/api/cep/01310100` com token de autenticação.
3. O Express executa `authMiddleware` — verifica o header `Authorization`.
4. O Express executa `validarCep` — confirma que o CEP tem 8 dígitos numéricos.
5. A rota chama `await axios.get('https://viacep.com.br/ws/01310100/json/')`.
6. O ViaCEP retorna JSON com logradouro, bairro, cidade, UF, DDD etc.
7. O backend repassa os dados ao frontend com status HTTP 200.
8. O frontend preenche os campos do formulário e registra a operação no log.

---

## 9. Comparativo das abordagens

| Recurso | Fetch | Axios | Async/Await | .then()/.catch() |
|---------|-------|-------|-------------|------------------|
| Nativo do browser | Sim | Não (biblioteca) | Sintaxe JS | Método de Promise |
| Usado no backend | Possível | Sim (no projeto) | Sim | Sim |
| Conversão JSON | Manual (`res.json()`) | Automática (`response.data`) | — | — |
| Legibilidade | Boa com await | Boa com await | Alta | Média |
| Onde usamos | Frontend (CEP e ruas) | Backend (ViaCEP) e frontend (UFs) | Frontend e backend | Frontend (ruas e UFs) |

Todas essas abordagens resolvem o mesmo problema: **executar operações de rede sem bloquear a aplicação**.

---

## 10. Conclusão

O projeto Busca CEP Cloud demonstra na prática como o JavaScript lida com operações assíncronas ao consumir APIs externas. As **Promises** são a base de todo o modelo; **Fetch** e **Axios** são ferramentas que retornam Promises ao fazer requisições HTTP; e **async/await** simplifica a escrita e leitura desse código.

A arquitetura em camadas — frontend → API Express → ViaCEP — mostra como o assincronismo opera em diferentes níveis: no navegador (Fetch) e no servidor (Axios), sempre sem bloquear a experiência do usuário.

---

## 11. Roteiro de apresentação oral (2–3 minutos)

> Use este roteiro como base. Fale com naturalidade — não decore palavra por palavra.

---

**[0:00 – 0:20] Abertura**

"Boa tarde! Vou apresentar o projeto **Busca CEP Cloud**, uma aplicação web que consulta endereços brasileiros usando APIs externas. O foco do trabalho é mostrar como o **assincronismo em JavaScript** permite fazer essas consultas sem travar a interface."

---

**[0:20 – 0:50] O problema e a solução**

"Quando buscamos um CEP na internet, a resposta não é instantânea — depende da rede e do servidor externo. Se o código fosse síncrono, a tela congelaria até a resposta chegar.

Para evitar isso, usamos **programação assíncrona**: o JavaScript dispara a requisição, continua executando outras tarefas, e quando a resposta chega, processa os dados. Isso é possível graças às **Promises**, que representam um valor que ainda vai chegar."

---

**[0:50 – 1:30] Demonstração prática**

*(Mostre o projeto rodando em http://localhost:3000)*

"Vou demonstrar. Na aba CEP, digito `01310-100` e clico em Buscar.

Por baixo dos panos, a função `mostrar()` usa **Fetch com async/await** para chamar nossa API Express em `/api/cep/:cep`. No servidor, usamos **Axios com async/await** para consultar o ViaCEP. Quando os dados voltam, os campos são preenchidos automaticamente.

Na aba Rua, o carregamento de estados usa **Axios com `.then()`** direto na API do IBGE. A busca de ruas usa **Fetch com `.then()`** no ViaCEP. São formas diferentes de trabalhar com Promises no mesmo projeto."

---

**[1:30 – 2:10] Explicando cada conceito**

"Resumindo os quatro conceitos:

- **Promises** — objeto que representa uma operação futura, com `.then()` para sucesso e `.catch()` para erro.
- **Fetch** — API nativa do navegador para requisições HTTP; usamos na busca de CEP e de ruas.
- **Async/await** — sintaxe que deixa o código assíncrono mais legível; usamos no frontend e no backend.
- **Axios** — biblioteca HTTP com conversão automática de JSON; usamos no servidor para chamar o ViaCEP e no frontend para carregar as UFs."

---

**[2:10 – 2:40] Arquitetura**

"O projeto tem uma arquitetura em camadas: o frontend não acessa o ViaCEP diretamente na busca por CEP. Ele passa pelo nosso backend Express, que valida o CEP, verifica autenticação e só então consulta a API externa. Isso separa responsabilidades e facilita o tratamento de erros."

---

**[2:40 – 3:00] Encerramento**

"Em resumo, o Busca CEP Cloud mostra na prática como Promises, Fetch, Axios e async/await trabalham juntos para consumir APIs externas de forma eficiente, mantendo a aplicação responsiva. Obrigado! Alguma pergunta?"

---

## 12. Referências

- [MDN — Introdução a Promises](https://developer.mozilla.org/pt-BR/docs/Web/JavaScript/Guide/Using_promises)
- [MDN — Fetch API](https://developer.mozilla.org/pt-BR/docs/Web/API/Fetch_API)
- [MDN — async/await](https://developer.mozilla.org/pt-BR/docs/Web/JavaScript/Reference/Statements/async_function)
- [Axios — Documentação oficial](https://axios-http.com/docs/intro)
- [ViaCEP — API de CEPs](https://viacep.com.br/)
- [IBGE — API de Localidades](https://servicodados.ibge.gov.br/api/docs/localidades)

---

*Documento gerado para apresentação acadêmica — Projeto Busca CEP Cloud.*
