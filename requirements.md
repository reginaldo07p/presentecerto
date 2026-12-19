# Requisitos — Presente Certo

## Objetivo

Criar uma experiência profissional e responsiva em português brasileiro, com tela inicial, quiz de recomendação e resultado de um único produto correspondente às respostas. A jornada deve ser preparada para venda própria via Pix, sem exibir ofertas inventadas nem permitir cobrança antes de a loja confirmar os dados e configurar o checkout.

## Fluxo

1. A tela inicial comunica o valor do quiz e oferece o botão “Iniciar quiz”. Não apresenta uma vitrine nem lista de produtos.
2. O quiz tem exatamente dez perguntas, uma por vez, progresso visível, respostas de escolha única, botão para voltar e opção para recomeçar.
3. Após a décima resposta, a recomendação identifica uma das nove categorias e exibe somente o produto correspondente, com imagem, informações e preço. Preços públicos de terceiros são apenas referência e precisam ser rotulados; não são oferta própria.
4. O proprietário confirmou com seu chefe os preços regulares anteriormente sugeridos e informou disponibilidade alta. A oferta de Natal usa 50% de desconto sobre esses valores regulares. O botão “Comprar” e o checkout permanecem bloqueados até confirmar o SKU exato, frete, direitos comerciais da imagem e autorização da BearPay para produtos físicos, além das configurações no Vercel. Não iniciar cobrança real nem de teste neste trabalho.
5. Enquanto checkout e cadastro físico não estiverem prontos, pode-se mostrar o preço de Natal confirmado, mas não inventar estoque específico ou frete, não atribuir preços de terceiros à loja e não abrir o checkout.
6. Permitir iniciar o quiz novamente a partir do resultado.

Cada resposta soma um ponto para a categoria escolhida. Em caso de empate, vence a categoria empatada escolhida mais recentemente.

## Categorias

O resultado pode indicar uma destas nove categorias: brinquedos, acessórios, jogos de tabuleiro, celulares, fones de ouvido, smartwatches, kits de caixa de ferramentas, kits de facas e kits de panelas.

## Integridade comercial e imagens

Os preços regulares anteriormente sugeridos foram confirmados pelo proprietário com seu chefe; os preços de terceiros continuam sendo apenas referências de pesquisa. O proprietário informou disponibilidade alta, registrada no catálogo, mas alguns modelos/SKUs ainda precisam ser identificados. Não afirmar frete grátis. O proprietário forneceu e pediu para usar as nove fotos; registrar essa origem junto às referências. A licença original/direitos comerciais das fotos ainda não foram confirmados, por isso `imageCommercialUseConfirmed` e `saleEnabled` permanecem falsas até confirmação. A venda segue bloqueada também enquanto frete, SKUs e elegibilidade BearPay para produtos físicos não forem confirmados.

## Pagamentos e hospedagem

A intenção é aceitar somente Pix via BearPay, sem link externo de compra. Não executar cobrança de teste. O código para Vercel está preparado, mas operação exige chave de API, segredo de webhook, banco MySQL persistente (`DATABASE_URL`), token administrativo e confirmação de compatibilidade/termos com a BearPay escolhida; esses segredos serão inseridos diretamente em Environment Variables do Vercel, nunca no chat/repositório. O site Manus atual é estático e não processa a API.

A preferência permanente do proprietário é publicar as alterações do site após concluí-las. A publicação Manus pode ser feita ao salvar a versão, mas essa preferência não configura nem executa deploy no Vercel. `publishing.auto_publish` permanece desligado; a publicação ocorre manualmente, conforme o fluxo da plataforma.
