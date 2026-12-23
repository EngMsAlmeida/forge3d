# Primeira sessão
1. Abra FORGE3D.exe. Novo recria a base. Para explorar o exemplo use Abrir → examples/Atlas.forge.
2. Arraste para girar, use a roda para aproximar e o botão direito para deslocar. F enquadra a cena. Marque os componentes à esquerda para definir a visibilidade.
3. Em Corpo ajuste primeiro a altura e depois as proporções. Role o painel para acessar cabeça e pés. Rosto aproxima a câmera.
4. Em Criar selecione o ângulo e adicione a imagem. Gerar relevo 3D usa somente a foto ativa. O resultado entra em Acessórios. Oculte o corpo para inspecioná-lo sozinho.
5. Em Textura role até Camadas e clique Nova. Escolha a cor, depois arraste na malha ou no mapa UV. Alt com arraste gira o corpo. Ctrl+Z e Ctrl+Y desfazem e refazem a pintura.
6. Para tatuar importe um PNG transparente em Importar decalque, regule tamanho e giro e clique no local. Revise nas duas vistas. PNG salva a composição.
7. Em Moda selecione Saia, Túnica ou Reto. Edite Frente e Costas arrastando as larguras. Ajuste altura, comprimento, cor e rugosidade. Aplicar estampa aceita imagem e redefine a cor para branco.
8. Marque as laterais que serão costuradas. Role até Simulação e clique Simular. Pause ao atingir o caimento desejado. Ajustes de forma reiniciam a malha.
9. Em Acessórios importe um GLB, glTF incorporado ou OBJ. Escolha o item na cena e ajuste posição, rotação e escala. A mochila de teste é um bloco simples.
10. Em Movimento use Transferir pesos à roupa depois de simular. Experimente os ciclos e observe junções, quadris e ombros. Parar retorna à base.
11. Salve o .forge com Ctrl+S e selecione o destino. Ctrl+O reabre o projeto. Há uma cópia local de recuperação a cada 45 s se o projeto couber na cota do navegador. Ela pode ser substituída pela próxima sessão.
12. Em Exportar selecione Visíveis ou uma peça e clique Exportar GLB. Use arquivos individuais para verificar escala e materiais antes de importar em um jogo.

## Versão 0.2 · Personagem completo
Na primeira execução da distribuição pública, em Criar baixe o modelo de pose. Escolha o perfil em Corpo antes de fazer a análise. Use uma imagem frontal de uma única pessoa de corpo inteiro. Evite braços cruzados e peças largas. Em Criar escolha Gerar personagem 360°. Essa ação ajusta a base do projeto atual. Na mesma sessão, em Criar use Reverter último ajuste para desfazer esse passo. A projeção opcional de cor na GPU cria uma camada que pode ser apagada ou retocada. O modo CPU usa apenas pontos corporais. O botão Gerar relevo 3D mantém a função anterior.

Abra Anatomia e marque Incluir órgãos. Use Focar tronco, depois F para retornar ao enquadramento completo. Desmarque os grupos que não quiser exportar. Salve o projeto para preservar as escalas e a visibilidade. Fotografias de referência ficam dentro do arquivo salvo e podem ser copiadas por quem tiver acesso a ele.

## Versão 0.3 · Anatomia por camadas

Veja [Anatomia por camadas](ANATOMY.md). Abra examples/Camadas.forge e clique em Anatomia. Inspecione a vista Dividido, ajuste a composição, alterne para Roupa e teste o resultado em Movimento. No modo básico apenas a pele é articulada com o rig e as roupas podem ser vinculadas. Ative as camadas para integrar as formas internas.

## Versão 0.4 · Vida

Abra examples/Vida.forge e entre em Vida. Clique em Simular para acompanhar os sistemas. Reiniciar retorna ao repouso. O [guia Vida](VIDA.md) descreve como controlar a contração, isolar os rins, testar a recuperação e exportar os recursos de jogo.
