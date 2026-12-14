# Matter Now

Protótipo 3D de terror em primeira pessoa feito com Three.js. Explore o labirinto, encontre quatro lembranças e descubra quem está escondido sob a forma da criatura.

O projeto abre diretamente no modo jogo. O menu inicial inicia a busca em primeira pessoa; a sombra aparece aleatoriamente em uma casa caminhável fora do campo frontal inicial e se orienta para o jogador enquanto o persegue. Use o botão no alto da tela para abrir o editor. O editor também pode ser aberto diretamente em `?mode=editor`; nele, o painel de eventos pode ser minimizado e reaberto e o painel de teleporte leva o jogador à casa clicada. A porta branca fica uma casa à esquerda do Evento 8 e aparece no mapa. O mapa também mostra o jogador, o monstro imóvel e os pontos de evento. Selecione jumpscare (vermelho) ou evento de terror (verde), clique em uma casa livre e preencha o título e a descrição. Cada anotação recebe um número, pode ser editada ou removida e fica salva no armazenamento local do navegador. As 14 anotações atuais também estão em `src/default-events.json` e são carregadas como configuração inicial em uma instalação nova. Cada evento dispara uma vez por partida. Em cada evento, selecione se o áudio é um sussurro, grito ou outro efeito sonoro; ao entrar naquela casa, o som toca junto com a legenda.

Os áudios estão separados em `public/audio/gritos/`, `public/audio/monstro/` e `public/audio/trilha-sonora/`; os arquivos também podem ser usados no editor por caminhos como `/audio/gritos/grito-de-miedo.mp3`. A faixa “Courten - Solitary” é a trilha principal e `audio-monstro.mp3` toca em loop quando o monstro está perto, inclusive quando alcança o jogador. A reprodução começa ao mover o jogador ou usar “Salvar e iniciar áudio”, que também salva alterações nos caminhos. A trilha principal para ao entrar no Evento 4, quando começa a corrida até a porta. Os gritos estão associados aos Eventos 2, 3, 5, 7, 10 e 13. Links HTTP/HTTPS diretos que entreguem áudio também são aceitos; páginas de vídeo do YouTube não são fontes de áudio.

Os links antigos do YouTube salvos nas anotações são substituídos por áudio local quando há um arquivo correspondente; os eventos e suas descrições são preservados.

A aura vermelha continua ativa e revela a posição da criatura através das paredes. As legendas cinematográficas aparecem durante a exploração.

O perseguidor usa o modelo `src/assets/creature.glb` fornecido para o projeto. O carregador ajusta o modelo à altura de aproximadamente 1,85 m e aplica uma silhueta quase totalmente preta, sem alterar o arquivo GLB original. A aura vermelha continua ativa. Se o GLB falhar ao carregar, a malha procedural articulada continua disponível como alternativa.

O GLB fornecido contém uma malha estática (cerca de 592 mil vértices), sem esqueleto nem animações. Nesta versão de editor, a criatura fica parada; quando o movimento for reativado, o modelo poderá acompanhar o inimigo como um conjunto, mas não animar braços, pernas ou cabeça individualmente sem uma versão rigada/exportada com animações.

## Executar

Requer Node.js 20.19+ ou 22.12+.

```bash
npm install
npm run dev
```

Abra no navegador o endereço local exibido pelo Vite. O modo jogo abre por padrão; use `W`, `A`, `S`, `D` para explorar e arraste o mouse sobre a cena para olhar ao redor. Para voltar ao editor, use o botão no alto da tela ou abra o endereço com `?mode=editor`.

Os membros individuais da criatura não se articulam porque o GLB não tem esqueleto.

## Controles

- `W`, `A`, `S`, `D`: mover
- Mouse: olhar ao redor
- `E`: investigar uma lembrança ou abrir a porta final
- `Esc`: pausar ou continuar a exploração

## Estado

Depois de encontrar as quatro lembranças, a porta final revela a origem da criatura: ela é o filho, transformado pela solidão, pela dor e pela raiva. Não há reencontro nem fuga feliz; a mãe nunca recupera o filho.
