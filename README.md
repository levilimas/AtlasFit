# AtlasFit API

Microserviço para processamento e armazenamento de dados de alunos, planos, assinaturas e pagamentos de uma rede de academias.

## Stack

| Tecnologia | Função |
| ------------ | -------- |
| Node.js + TypeScript | Runtime e linguagem |
| Fastify | Framework HTTP |
| PostgreSQL | Banco de dados relacional |
| Prisma | ORM, migrations e seeds |
| pg-boss | Fila de processamento assíncrono (usa o próprio PostgreSQL) |
| Vitest | Testes unitários |
| Swagger UI | Documentação interativa da API |
| Docker Compose | Orquestração da infraestrutura |

---

## Como rodar

### Pré-requisitos

- [Docker](https://www.docker.com/) e Docker Compose
- (Opcional) Node.js 20+ para desenvolvimento local

### Subindo o projeto

```bash
# 1. Clone o repositório
git clone <repo-url>
cd atlasfit

# 2. Suba os containers (app + PostgreSQL)
docker compose up --build -d

# 3. Rode as migrations de dentro do container
docker compose exec app npx prisma migrate dev --name init

# 4. (Opcional) Popule o banco com dados de exemplo
docker compose exec app npx prisma db seed
```

A aplicação estará disponível em **<http://localhost:3000>**.

> **Importante:** Migrations e seeds devem ser executados de dentro do container (`docker compose exec app ...`). O adapter-pg do Prisma pode apresentar falha de autenticação ao conectar do host ao PostgreSQL no Docker, por diferenças na resolução de rede. De dentro do container, a comunicação é direta e funciona sem problemas.

### Documentação da API

A documentação com swagger fica em **<http://localhost:3000/docs>**. Dá pra ver todos os endpoints, schemas e testar as requisições direto pelo navegador — incluindo upload de arquivo, podendo ser feita diretamente com postman ou insomnia.

Também criei uma interface simplificada de upload em **<http://localhost:3000/upload>**, com drag & drop e acompanhamento do status em tempo real.

### Rodando os testes

```bash
npm install
npm test
```

### Desenvolvimento local (sem Docker para a app)

```bash
npm install
docker compose up db -d
cp .env.example .env
npm run db:migrate
npm run db:seed
npm run dev
```

---

## Endpoints

| Método | Rota | Descrição |
| -------- | ------ | ----------- |
| `POST` | `/imports` | Recebe arquivo JSON/CSV via multipart e inicia importação de forma assíncrona |
| `GET` | `/imports/:id` | Retorna status, métricas e contadores de uma importação feita |
| `GET` | `/students?limit=&cursor=` | Lista alunos com paginação por cursor |
| `GET` | `/health` | Health check da aplicação |
| `GET` | `/upload` | Interface visual para upload de arquivos, a ideia foi facilitar o teste, mas o importante de fato é o funcionamento da rota |
| `GET` | `/docs` | Documentação feita para uma melhor visualização (Swagger UI) |

---

 -Na documentação eu pensei em usar o @scalar/fastfy-api-reference, mas vi que eu não conseguiria de forma nativa, ter o campo de importação manual para arquivos, aí voltei a ideia do swagger-ui

## Exemplos de uso

### Importar arquivo

```bash
curl -X POST http://localhost:3000/imports \
  -F "file=@samples/import-example.json"
```

Resposta `202 Accepted`:

```json
{
  "importId": "uuid-da-importacao"
}
```

Se o mesmo arquivo for enviado novamente, retorna `409 Conflict`:

```json
{
  "message": "Arquivo já importado anteriormente.",
  "importId": "uuid-da-importacao-original"
}
```

### Consultar status da importação

```bash
curl http://localhost:3000/imports/{importId}
```

```json
{
  "id": "uuid",
  "filename": "import-example.json",
  "status": "completed",
  "totalRecords": 13,
  "processedRecords": 13,
  "errorCount": 0,
  "errorDetails": null,
  "createdAt": "2025-01-01T00:00:00.000Z",
  "updatedAt": "2025-01-01T00:00:01.000Z"
}
```

Os status possíveis são: `pending` → `processing` → `completed` | `failed`.

### Listar alunos (paginação por cursor)

```bash
# Primeira página
curl "http://localhost:3000/students?limit=10"

# Próxima página
curl "http://localhost:3000/students?limit=10&cursor=uuid-do-ultimo-aluno"
```

```json
{
  "data": [
    {
      "id": "uuid",
      "name": "João Silva",
      "email": "joao@email.com",
      "cpf": "12345678909",
      "createdAt": "2025-01-01T00:00:00.000Z",
      "updatedAt": "2025-01-01T00:00:00.000Z"
    }
  ],
  "cursor": "uuid-do-ultimo-aluno-ou-null"
}
```

Quando `cursor` retorna `null`, não há mais páginas.

---

## Formato dos arquivos de importação

### JSON

Um único arquivo pode conter todas as entidades:

```json
{
  "students": [
    { "name": "João Silva", "email": "joao@email.com", "cpf": "12345678909" }
  ],
  "plans": [
    { "code": "MENSAL", "name": "Plano Mensal", "price": 99.90 }
  ],
  "subscriptions": [
    { "studentEmail": "joao@email.com", "planCode": "MENSAL", "startDate": "2025-01-01" }
  ],
  "payments": [
    {
      "studentEmail": "joao@email.com",
      "planCode": "MENSAL",
      "startDate": "2025-01-01",
      "amount": 99.90,
      "paidAt": "2025-01-05"
    }
  ]
}
```

### CSV

Usa coluna `_type` como discriminador de entidade:

```csv
_type,name,email,cpf,code,price,studentEmail,planCode,startDate,amount,paidAt
student,João Silva,joao@email.com,12345678909,,,,,,
plan,Plano Mensal,,,MENSAL,99.90,,,,
subscription,,,,,,joao@email.com,MENSAL,2025-01-01,,
payment,,,,,,joao@email.com,MENSAL,2025-01-01,99.90,2025-01-05
```

Mais exemplos na pasta `samples/` (JSON e CSV com cenários variados).

---

## Modelagem do banco

```text
┌──────────┐       ┌──────────┐
│ students │       │  plans   │
├──────────┤       ├──────────┤
│ id       │       │ id       │
│ name     │       │ code (UK)│
│ email(UK)│       │ name     │
│ cpf?     │       │ price    │
└────┬─────┘       └────┬─────┘
     │                  │
     │  ┌───────────────┘
     │  │
┌────▼──▼──────────┐
│  subscriptions   │
├──────────────────┤
│ id               │
│ student_id (FK)  │
│ plan_id (FK)     │
│ start_date       │
│ status           │
│ UK(student,plan, │
│    start_date)   │
└────────┬─────────┘
         │
┌────────▼─────────┐     ┌──────────┐
│    payments      │     │ imports  │
├──────────────────┤     ├──────────┤
│ id               │     │ id       │
│ subscription_id  │     │ filename │
│ amount           │     │ file_hash│
│ paid_at          │     │ status   │
└──────────────────┘     │ métricas │
                         └──────────┘
```

---

## Decisões técnicas

### Arquitetura

Separei o código em camadas com responsabilidade clara, sem over-engineering, ou seja, a ideia é que quem olhar pra estrutura de pastas e aruivos, de cara tenha a noção exata do que cada uma se trata:

```text
src/
  routes/     → Camada HTTP (recebe request, valida, retorna)
  services/   → Lógica de negócio
  workers/    → Processamento assíncrono (consome fila)
  parsers/    → Parse de JSON e CSV
  validators/ → Validações (CPF)
  schemas/    → DTOs e schemas OpenAPI
  lib/        → Infraestrutura (Prisma, pg-boss)
  types/      → Tipos TypeScript
```

A rota não acessa banco diretamente, o service não conhece HTTP, o parser não depende do banco. Lendo a estrutura de pastas já dá pra entender o que cada parte faz.

### Fila: pg-boss em vez de Redis/RabbitMQ ou BullMQ

Escolhi pg-boss porque usa o próprio PostgreSQL como backend de fila. Isso elimina a necessidade de um serviço Redis adicional no Docker Compose, simplificando a infraestrutura. Para o escopo de um microserviço de importação, a vazão é mais do que suficiente. No caso de ser algo com muito mais dados, aí sim, a infra deveria ser mais robusta, onde eu acrescentaria um RabbitMQ + redis, ou outras ferramentas pra mensageria.

Se o volume crescesse para milhões de jobs/dia, aí sim faria sentido migrar pra Redis. Mas pra esse cenário, pg-boss resolve sem adicionar complexidade.

### Idempotência

Duas camadas de proteção contra duplicatas:

1. **Hash SHA-256 do arquivo** — ao receber o upload, calculo o hash do conteúdo. Se já existe uma importação com o mesmo hash, retorno `409` (conflito) com o `importId` original sem reprocessar.

2. **Upsert por chave de negócio** — students por `email`, plans por `code`, subscriptions por `studentId + planId + startDate`. Se vierem os mesmos dados num arquivo ligeiramente diferente (um espaço a mais, uma nova linha, por exemplo), o hash muda, mas o upsert evita duplicação no banco, ou seja, ele basicamente, só atualiza.

### Consistência transacional

A importação roda dentro de uma transação PostgreSQL (`prisma.$transaction`). A ordem de inserção respeita foreign keys: **Students → Plans → Subscriptions → Payments**. Uma subscription só é criada se o student e o plan já existirem, como pedido nas regras de negócio.

### Paginação por cursor

Escolhi com cursor (baseado em `id`) em vez de offset/limit, porque com offset, quanto mais avança nas páginas, mais lento fica — o banco precisa contar todas as linhas anteriores. Com cursor, a performance é constante porque ele olha a partir "deste ID", ou seja, do anterior em diante.

Além disso, offset tem o problema de page drift: se um registro é inserido durante a navegação, itens se repetem ou são pulados. Cursor não tem esse problema.

### Processamento assíncrono

O `POST /imports` não processa o arquivo na hora. O fluxo:

1. Calcula hash e verifica idempotência
2. Salva o arquivo em disco
3. Cria registro de importação (status: `pending`)
4. Publica job na fila pg-boss
5. Retorna `202 Accepted` com o `importId`

O worker consome a fila em background, processa o arquivo e atualiza status e métricas. Assim o cliente não fica preso esperando o processamento terminar.

### Validação de CPF

O CPF é opcional. Quando passado, eu valido se são 11 dígitos numéricos. Os registros com CPF inválido são contabilizados como erro, mas não impedem o processamento dos demais, ou seja, erro parcial, sem interromper o fluxo.

### Validação de pagamentos

Antes de criar um pagamento, somo os pagamentos já existentes daquela subscription e verifico se o novo valor não ultrapassa o preço do plano. Se ultrapassar, o pagamento é rejeitado e registrado como erro.

### Documentação com Swagger UI

Os schemas de cada rota servem pra três coisas ao mesmo tempo: o Fastify valida request/response automaticamente, o TypeScript infere os tipos, e o Swagger UI gera a documentação a partir da spec OpenAPI. Não preciso manter documentação separada do código. Facilita assim, o teste e a visualização do que ocorre em cada endpoint.

---

## Testes

Usei Vitest por ser mais rápido que Jest e precisar de menos configuração.

30 testes em 5 suítes:

| Suíte | O que testa |
| ------- | ------------- |
| Parser JSON | Parse completo, entidades ausentes, JSON inválido |
| Parser CSV | Parse com `_type`, tipos desconhecidos |
| Factory de parser | Seleção por extensão, extensão inválida |
| Idempotência | Hash idêntico para mesmo conteúdo, diferente para conteúdos distintos |
| Upsert | Cria quando não existe, atualiza quando já existe, não duplica |
| Soma de pagamentos | Parciais, valor exato, rejeita quando excede preço do plano |
| Validação de CPF | Formatos válidos e inválidos |
| Health check | Resposta correta do endpoint |

```bash
npm test
```

---

## Scripts disponíveis

| Script | Descrição |
| -------- | ----------- |
| `npm run dev` | Inicia servidor com hot reload |
| `npm run build` | Compila TypeScript |
| `npm start` | Executa o build compilado |
| `npm test` | Roda testes unitários |
| `npm run test:watch` | Testes em modo watch |
| `npm run db:migrate` | Cria/aplica migrations |
| `npm run db:seed` | Popula banco com dados de exemplo |
| `npm run db:generate` | Regenera o Prisma Client |
| `npm run db:studio` | Interface visual do banco (Prisma Studio) |

### Enfim, acho que é isso, se necessário, o projeto pode ser evoluído
