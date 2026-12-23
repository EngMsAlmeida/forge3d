# Arquitetura
O host x64 em src/Host.cs usa WinForms e WebView2. O domínio virtual forge.local aponta para arquivos da pasta app. Sem serviço HTTP ou API remota. O host recebe dados base64, pede o destino no Windows e substitui o arquivo através de temporário local. O perfil fica em %LOCALAPPDATA%/Forge3D.

src/core.js converte faces do grupo body em índices por posição e UV, recompõe normais nos cortes da textura, aplica deformações em metros e verifica malhas. src/main.js controla a cena Three.js, painéis, pintura, transferência de pesos e exportadores. src/cloth.js mantém partículas e restrições separadas do renderizador. src/depth.js normaliza a referência, chama app/infer.js em worker descartável e constrói um relevo da saída de profundidade. Assim a edição manual continua disponível sem pesos e sem CUDA.

Projeto v1 em JSON com parâmetros, cores, PNG das camadas, referências e anexos em data URI, molde, costuras, estado dos vértices simulados e indicação de vínculo. Rig e clipes são reconstruídos pelo programa. Caches, desfazer, tempo e câmera são transitórios. GLB é o formato de intercâmbio. A aplicação não requer Node no uso normal.

## Versão 0.2
src/pose-worker.js inicializa o modelo MediaPipe em um Worker por chamada. src/fit.js limita a entrada a 1024 px no maior lado, estima razões corporais normalizadas pelo tronco, limita parâmetros e, na GPU, rasteriza cores de triângulos frontais no atlas UV. A camada é separada. O Worker é descartado em sucesso, cancelamento ou erro. Não há coleta remota de imagens. src/organs.js constrói malhas de ilustração independentes em coordenadas da HM08. O formato v1 continua legível com valores padrão para novos campos.

## Versão 0.3

src/layers.js cria volumes, agrupa a geometria por camada com cores por vértice e aplica pesos segmentares no esqueleto existente. Órgãos e olhos têm seus transformes de repouso incorporados antes da vinculação. A superfície subcutânea herda UV e pesos. O contorno externo considera gordura, músculos, espessura da pele e estrutura óssea. O ajuste do tecido usa seções da pele amostradas a intervalos de 20 mm e 32 direções de suporte. O solver usa o mesmo limite a cada passo. Na exportação parcial, o programa cria uma hierarquia independente de ossos quando a pele não estiver incluída.

## Versão 0.4

src/envelope.js indexa triângulos em células da projeção XY e calcula extremos ao longo de Z. src/organs.js ajusta cada ponto antes do vínculo e reserva espaço para a expansão pulmonar. src/physiology.js gera alvos de deformação relativos e curvas de animação. src/game-state.mjs é independente do renderizador. O projeto preserva o campo life e mantém os primeiros oito índices dos órgãos para ler projetos existentes.
