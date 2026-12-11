# Bazar Rei da Defender

Landing page expositora de peças e acessórios, sem carrinho ou checkout. O objetivo é apresentar cada item em foto e vídeo e iniciar negociações diretamente com o Túlio pelo WhatsApp **+55 43 9928-4506**.

## Situação da V1
- ✅ Página de apresentação responsiva, tema escuro inspirado na bandeira britânica e logotipo do Rei da Defender vetorizado a partir do arquivo fornecido.
- ✅ Busca, filtro por categoria, ordenação, cards, visualização ampliada e vídeo de cada peça.
- ✅ Link individual de WhatsApp com nome, código e preço do produto, sem inventar pagamentos ou estoque.
- ✅ Estrutura para estados \`disponivel\`, \`em_negociacao\` e \`vendido\`.
- ✅ Backend transacional de reservas por 24h preparado em \`backend/\`.
- ⏳ Catálogo real: **aguardando SRT, fotos, vídeos e valores**. Há exemplos *visuais* claramente identificados; nenhum está anunciado.
- ⏳ Backend 24h e site público: **exigem configuração/deploy**, conforme abaixo. Não confundir uma prévia estática com reservas funcionando.

## Cadastrar itens
Editar \`data/products.json\`. Os itens só aparecem no site quando possuem \`published:true\`. Exemplo de formato em \`data/products.example.json\`.

Campos:
- \`id\`: código único, p.ex. \`RDB-001\`, sem acentos ou espaços.
- \`name\`: nome da peça.
- \`category\`: categoria para os filtros.
- \`price\`: preço numérico em BRL, sem \`R$\`; \`null\` = sob consulta.
- \`description\`: informações da peça.
- \`condition\`: nova/usada/revisada etc.
- \`images\`: array de caminhos relativos, ex.: \`assets/produtos/RDB-001/01.jpg\`.
- \`video\`: caminho da apresentação, ex.: \`assets/produtos/RDB-001/video.mp4\`. Evite vídeos pesados no GitHub Pages; o ideal é hospedar fora do repositório e usar URL HTTPS.
- \`status\`: \`disponivel\`, \`em_negociacao\` ou \`vendido\`.
- \`holdUntil\`: ISO 8601 futuro, apenas para bloqueios ajustados manualmente no JSON.
- \`createdAt\`: data ISO, para ordenar.
- \`published\`: \`true\` para publicar.

**Atenção:** quando a mesma peça aparece em vários takes, mantenha o mesmo ID. Não crie anúncios duplicados; agrupe fotos e trechos em um só produto.

## Publicar no GitHub Pages
No GitHub: **Settings → Pages → Build and deployment → Deploy from a branch → main / (root)**. O endereço esperado, **após** ativar o Pages, é:
https://raullosbuenos-prog.github.io/Bazar-Rei-da-Defender/

Não é necessário instalar dependências para o front-end.

## Reservas compartilhadas por 24 horas
**JavaScript puro no GitHub Pages não consegue manter um estado compartilhado confiável entre visitantes.** \`localStorage\` não serve para bloquear um item para todos.

Por isso há um backend opcional em \`backend/src/index.js\`, usando **Cloudflare Workers + Durable Objects + Turnstile**:
- O usuário abre a peça e clica **Reservar por 24h** (a abertura do card **não** bloqueia o estoque automaticamente).
- É solicitado um desafio anti-bot Turnstile.
- O Worker confirma que o código está publicado no catálogo e realiza a reserva numa operação transacional.
- Se outro visitante já reservou o mesmo item, a segunda tentativa retorna conflito.
- O bloqueio é exibido como **Em negociação** até a expiração de 24h.
- Ao vencer, o estado volta a **Disponível**, a não ser que a equipe tenha marcado o produto como **Vendido** no JSON.
- A reserva é apenas provisória; abrir o WhatsApp não implica que a mensagem foi enviada ou que a venda foi fechada.

### Ativar (precisa de contas Cloudflare)
1. Ativar GitHub Pages e publicar ao menos um item real em \`data/products.json\`.
2. Criar widget no Cloudflare Turnstile para o domínio público, obtendo **site key** e **secret key**.
3. Instalar Wrangler localmente com Node.js. Na pasta \`backend\`, executar \`npx wrangler deploy\`; durante configuração inicial, seguir as solicitações de login da sua conta.
4. Guardar a chave **somente no Worker**, executando \`npx wrangler secret put TURNSTILE_SECRET\`. **Nunca colocar a secret key no frontend nem no GitHub.**
5. Conferir \`ALLOWED_ORIGIN\` e \`CATALOG_URL\` em \`backend/wrangler.toml\` se usar domínio personalizado.
6. Editar \`assets/config.js\` com a URL https do Worker (campo \`reservationApi\`) e a **site key pública** (campo \`turnstileSiteKey\`).
7. Testar com dois navegadores diferentes e verificar que o mesmo item só aceita uma reserva. Também validar disponibilidade após expiração.

O backend ainda **não foi implantado**: não há conta Cloudflare configurada nem chaves de Turnstile disponíveis nesta conversa. Enquanto isso, a página mostra o botão **Negociar no WhatsApp**, sem prometer bloqueio automático.

### Limitações operacionais
- O endpoint reserva por 24h quando há um clique explícito, não quando a pessoa apenas visualiza a peça.
- É necessário validar interesse real no WhatsApp. Caso alguém reserve e não envie a mensagem, o item ficará bloqueado até expirar.
- Turnstile reduz abuso automático, mas não elimina reservas mal-intencionadas. Antes de operar com grande volume, adicione limite por visitante e ferramenta administrativa para cancelar reservas antecipadamente.
- O pagamento, frete, conservação e finalização são definidos diretamente com Túlio.

## Próximas entregas ao receber o SRT
Seguir o **Protocolo de Edição | Rei da Defender** para o vídeo longo de YouTube e os melhores Reels e, adicionalmente:
1. Detectar cada item mostrado, incluindo todos os takes do mesmo item.
2. Mapear começo/fim exatos em timecode ORIGINAL, incluindo preço efetivamente falado (não inventar preço).
3. Criar tabela de identificação do produto (ID, nome, preço, IN/OUT, trechos, observações).
4. Incluir os cortes por peça no **mesmo pseudocódigo único** para EditPilot, com agrupamentos e fronteiras.
5. Atualizar \`data/products.json\`, vincular fotos/vídeos e publicar catálogo.

## Identidade
Logo oficial enviada pelo usuário, simplificada em vetor para uso responsivo: \`assets/rei-da-defender.svg\`.
As molduras transparentes para pós-produção são entregues separadamente em PNG 1080x1920, 1080x1350 e 1920x1080.