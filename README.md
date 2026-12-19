# Presente Certo

Site de recomendação de presentes com quiz de dez perguntas e página final de um único produto. A compra está preparada para acontecer dentro do site por Pix via BearPay, sob travas de segurança. O alvo de hospedagem deste pacote é Vercel; este trabalho não executa deploy nem ativa pagamentos.

## Estado atual

O quiz e a página de resultado estão prontos. Há fotos de referência associadas às nove categorias; cinco fotos foram atualizadas em 19 de dezembro de 2026. Os SKUs exatos, direitos comerciais das imagens, fretes e dados finais da loja ainda precisam ser confirmados. O checkout permanece bloqueado e não foram criadas cobranças de teste.

A documentação da BearPay consultada informa que a API usa o ambiente real e não oferece sandbox. Também falta confirmação escrita da BearPay de que a conta aceita a venda de produtos físicos e de qual entidade e parceiro liquidam os pagamentos. Mantenha as travas de checkout desligadas até resolver isso e preparar a operação da loja.

## Verificações locais

Requer Node.js compatível com Vercel e pnpm 10.18.0, versão fixada no `package.json`.

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm build:static
```

Os testes de BearPay usam respostas simuladas e não enviam requisições ao provedor. `pnpm build:static` gera o site em `dist/public`. `pnpm dev` é o servidor de desenvolvimento do starter Manus e não simula as funções Vercel nem um gateway.

## Hospedar no Vercel

1. Extraia o ZIP e conecte o projeto ao Vercel por um repositório Git ou pela CLI oficial do Vercel. Use a pasta raiz do projeto como Root Directory.
2. O `vercel.json` já configura instalação com `pnpm install --frozen-lockfile`, build com `pnpm build:static`, saída `dist/public`, rewrites da API e fallback da SPA. Não é necessário adicionar uma função ou framework separado.
3. Crie um banco MySQL externo persistente, acessível pelas funções do Vercel. Crie um banco dedicado à loja e aplique `server/bearpay/schema.sql` nele uma única vez. Não aplique o schema no banco compartilhado do Manus.
4. Em Vercel → Project → Settings → Environment Variables, configure as variáveis descritas abaixo. Não coloque segredos em arquivos do site, Git, navegador ou mensagens.
5. Faça um deploy de Preview ou Production pelo seu próprio painel/CLI e confira a página e as rotas. Com as travas fechadas, `GET /api/checkout/availability?productId=toy` deve responder `{"available":false}`. Essa verificação não cria cobrança.

O usuário é responsável por conectar a conta, executar os deploys e manter banco, domínio, políticas comerciais e segredos. Este pacote não executa deploy.

## Variáveis de ambiente

| Variável | Uso | Estado inicial recomendado |
| --- | --- | --- |
| `DATABASE_URL` | Conexão privada ao MySQL persistente usado para pedidos e webhooks. | Configurar somente depois de criar o banco; codifique caracteres especiais da senha na URL. |
| `BEARPAY_API_KEY` | Chave privada da API BearPay, usada apenas na função Vercel. | Vazia até a conta e a autorização para produtos físicos serem confirmadas. |
| `BEARPAY_WEBHOOK_SECRET` | Segredo HMAC fornecido ao criar o webhook na BearPay. | Vazio até configurar e validar a operação. |
| `BEARPAY_LIVE_ENABLED` | Trava geral para chamadas de cobrança. | `false`. |
| `BEARPAY_PHYSICAL_PRODUCTS_APPROVED` | Confirmação explícita de que a BearPay autorizou produtos físicos para esta conta. | `false`. |
| `ORDER_ADMIN_TOKEN` | Protege `GET /api/merchant/orders`, que retorna dados pessoais e pedidos. | Opcional se a rota não for usada; gere um token aleatório com pelo menos 32 caracteres. |

O arquivo `.env.example` contém apenas nomes e valores de exemplo. Não o substitua por segredos reais nem envie um `.env` ao repositório. As duas travas precisam estar como texto `true` para o checkout funcionar, além de o banco, a chave, o segredo do webhook e o catálogo estarem configurados. Não abra essas travas para “testar”: a API BearPay consultada não tem sandbox.

## Cadastrar o catálogo real

Edite `shared/catalog.ts` somente com itens que a loja realmente vende. A loja informou alta disponibilidade e confirmou os preços regulares, mas os campos transacionais continuam incompletos enquanto faltarem SKU exato, frete e confirmação dos direitos comerciais da foto. Para habilitar futuramente, preencha `productName`, `imageUrl`, `priceCents` (preço de Natal), `shippingCents` e `details` com dados reais; use centavos inteiros. Ative `saleEnabled` apenas após resolver também a elegibilidade BearPay para produtos físicos e a configuração do checkout.

O frete do checkout é um valor fixo por produto. O projeto não consulta CEP, transportadora, estoque ou ERP. O total cobrado é preço mais frete. Não use preço, foto ou disponibilidade de varejistas como se fossem dados da sua loja.

Antes de vender, publique política de privacidade, termos da loja, prazos e regiões de entrega, trocas, cancelamentos e reembolsos. O formulário coleta nome, e-mail, telefone opcional e endereço de entrega.

## Rotas da API

- `GET /api/checkout/availability?productId=<id>`: informa se o checkout está habilitado para a categoria.
- `POST /api/checkout/charges`: valida os dados, registra o pedido e solicita somente Pix. Envie `Idempotency-Key` com UUID e dados do cliente/endereço em JSON.
- `GET /api/checkout/orders/<uuid>`: consulta o estado do pedido para a tela do checkout.
- `POST /api/checkout/webhook`: URL pública a informar à BearPay quando a operação estiver autorizada: `https://<seu-dominio>/api/checkout/webhook`. Configure os eventos `charge.paid` e `charge.expired` e use o mesmo segredo de webhook em `BEARPAY_WEBHOOK_SECRET`.
- `GET /api/merchant/orders?limit=50&offset=0`: rota administrativa; exige `Authorization: Bearer <ORDER_ADMIN_TOKEN>`. Nunca a chame pelo navegador público.

O webhook verifica a assinatura HMAC-SHA256 do corpo bruto e registra cada evento de forma idempotente. A confirmação de pagamento depende do webhook autenticado. O banco guarda dados do comprador e do endereço para atendimento do pedido; limite o acesso e a retenção conforme a política da loja.

## Limites e segurança

A integração ainda não foi validada contra uma cobrança real. O projeto usa mocks nos testes e não faz chamadas ao gateway durante o build. A BearPay informa que a API disponível usa ambiente real; por isso não faça cobranças de teste.

Há termos publicados em outro domínio BearPay que proíbem produtos físicos, mas a relação entre esse domínio e `bearpay.online` não está comprovada. Peça à BearPay confirmação escrita da elegibilidade de produtos físicos, da entidade responsável e do parceiro de liquidação antes de habilitar vendas. Até lá, mantenha `BEARPAY_PHYSICAL_PRODUCTS_APPROVED=false` e `BEARPAY_LIVE_ENABLED=false`.
