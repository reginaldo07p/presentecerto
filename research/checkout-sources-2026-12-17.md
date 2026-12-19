# Fontes para preparação do checkout Vercel/BearPay

Verificado em 17/12/2026 para preparar o código, sem criar cobranças ou fornecer credenciais.

## Vercel Functions

Fonte oficial: https://vercel.com/docs/functions/runtimes/node-js

A documentação atual confirma que funções Node.js podem ser escritas em TypeScript na pasta raiz `api/` e usar a exportação Web Standard `export default { fetch(request: Request) { ... } }`. Também confirma suporte aos objetos `Request`/`Response` e às APIs Node.js no runtime. O adaptador em `api/index.ts` segue esse formato; como usa `mysql2`, deve executar no runtime Node.js, não Edge. Variáveis de ambiente são configuradas no painel do Vercel e lidas no servidor.

## BearPay — limite de verificação

Documentação encontrada: https://www.bearpaybr.com/docs

Essa documentação descreve uma API em `https://www.bearpaybr.com/api/v1/charges`, com cobrança Pix por chave de API, `external_id`, campos de cliente, `pix_code` e `expires_at`, e recomenda chave de API restrita a receber pagamentos. **Não foi possível confirmar que `bearpaybr.com` é o mesmo gateway/domínio `bearpay.online` escolhido pelo proprietário.** A pesquisa por documentação oficial sob `bearpay.online` não encontrou uma fonte técnica confiável para resolver a relação. Portanto, não alteramos o endpoint `www.bearpay.online` já codificado nem tratamos a documentação do outro domínio como prova de compatibilidade.

O README existente também registra termos publicados em outro domínio BearPay que podem excluir produtos físicos e informa que a relação com `bearpay.online` não foi comprovada. Antes de ativar chamadas reais, o proprietário deve obter da BearPay confirmação escrita do domínio/API correto, elegibilidade para vender produtos físicos, formato e autenticação do webhook e conta/entidade de liquidação. Enquanto isso, manter `BEARPAY_LIVE_ENABLED=false` e `BEARPAY_PHYSICAL_PRODUCTS_APPROVED=false`; nenhum teste de cobrança foi feito.

## Requisitos do projeto para Vercel

Além da chave privada BearPay e segredo de webhook, a implementação atual precisa de `DATABASE_URL` para um MySQL persistente (idempotência e pedidos), e opcionalmente `ORDER_ADMIN_TOKEN` para a rota administrativa. A migração `server/bearpay/schema.sql` precisa ser aplicada nesse banco antes da ativação. Não enviar segredos pelo chat nem commitá-los no repositório.
