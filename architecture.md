# Arquitetura e design — Presente Certo

## Aplicação e experiência

Aplicação de página única em React, TypeScript e Vite. O build estático sai em `dist/public`. Direção visual: catálogo urbano impresso — contraste forte, cores chapadas, tipografia sem serifa pesada, linhas pretas e formas retas, com a fotografia real do produto como elemento principal. Laranja vivo funciona como cor de ação, sobre uma base de papel claro e tinta preta; sem gradientes decorativos, sombras suaves de cartão ou serifas de template. A entrada usa composição assimétrica com miniaturas selecionáveis; quiz e resultado seguem o mesmo vocabulário gráfico e mantêm estados claros e legíveis. A marca usa seu símbolo ilustrado no cabeçalho, rodapé e favicon, com ícone de presente como fallback.

A Home controla as telas `intro`, `quiz` e `result`. A entrada apresenta o benefício do quiz e o CTA “Iniciar quiz”. O quiz mostra uma pergunta por vez, com dez perguntas no total, progresso, navegação para voltar e reinício. Após a última resposta, a recomendação escolhe uma de nove categorias; em seguida, a interface exibe apenas o produto correspondente, nunca uma vitrine.

Cada escolha soma um ponto para seu produto/categoria; em empate, vence a opção empatada escolhida mais recentemente. As respostas ficam no estado do navegador e não são persistidas.

## Produtos, fontes e checkout

`shared/catalog.ts` é a fonte dos dados transacionais reais. O proprietário informou alta disponibilidade e confirmou os preços regulares sugeridos. O SKU exato, frete, direitos comerciais das fotos e autorização operacional de venda ainda faltam. `isGiftProductSaleReady` exige todos esses dados e as flags explícitas de disponibilidade, direitos de imagem e `saleEnabled`.

`shared/product-references.ts` mantém, separadamente, nove candidatos, fotos fornecidas pelo proprietário, preços regulares confirmados e referências públicas de mercado. Cinco fotos foram substituídas por imagens recebidas em 19 de dezembro de 2026 (blocos, carteira, Dixit, headphone e panelas); a galeria usa `object-fit: contain` para evitar cortes dos produtos. Uma oferta de Natal a 50% é calculada sobre esses preços regulares, mas fica separada do catálogo transacional. `research/product-references-2026-12-17.md` registra fontes e divergências de SKU. As imagens WebP ficam em `client/public/images/gift-references/`; direitos comerciais ainda requerem confirmação. Nenhuma referência habilita checkout.

Se faltar qualquer dado comercial ou autorização, o CTA fica desabilitado e o checkout não abre. Não realizar transações reais nem de teste nesta etapa. A integração Pix BearPay própria tem código em `api/index.ts` e `server/bearpay/`, mas depende no Vercel de chave BearPay, segredo do webhook, MySQL compatível (`DATABASE_URL`), token administrativo, configuração do webhook e flags de ativação autorizadas pelo proprietário. O site Manus permanece estático e não processa a API.

## Hospedagem e publicação

`vercel.json` configura instalação com pnpm, build `pnpm build:static`, saída `dist/public` e rewrites da SPA, mantendo o código preparado para hospedagem no Vercel. Nenhum deploy ao Vercel é presumido ou executado. O site Manus pode ser publicado separadamente quando as alterações estiverem concluídas; `publishing.auto_publish` está `false`, portanto a preferência contínua de publicação é atendida por publicação manual, não automática.

## Estrutura principal

- `client/src/pages/Home.tsx`: entrada, quiz de dez perguntas, recomendação e seleção do resultado.
- `client/src/components/BrandMark.tsx`: marca ilustrada e fallback.
- `client/src/components/ProductResultPage.tsx`: apresentação do produto, referências e proteção do CTA/checkout.
- `client/src/lib/recommendation.ts`: pontuação e desempate da recomendação.
- `shared/catalog.ts`: categorias e campos reais de oferta, com bloqueio de venda por padrão.
- `shared/product-references.ts`: catálogo separado de candidatos, imagens e faixas de preço pesquisadas.
- `client/src/index.css`: identidade visual e layouts responsivos.
- `api/index.ts` e `server/bearpay/`: integração futura BearPay, dependente de configuração e execução no Vercel.
