# Arquitetura
O host x64 em src/Host.cs usa WinForms e WebView2. O domínio virtual forge.local aponta para arquivos da pasta app. Sem serviço HTTP ou API remota. O host recebe dados base64, pede o destino no Windows e substitui o arquivo através de temporário local. O perfil fica em %LOCALAPPDATA%/Forge3D.

src/core.js converte faces do grupo body em índices por posição e UV, recompõe normais nos cortes da textura, aplica deformações em metros e verifica malhas. src/main.js controla a cena Three.js, painéis, pintura, transferência de pesos e exportadores. src/cloth.js mantém partículas e restrições separadas do renderizador. src/depth.js normaliza a referência, chama app/infer.js em worker descartável e constrói um relevo da saída de profundidade. Assim a edição manual continua disponível sem pesos e sem CUDA.

Projeto v1 em JSON com parâmetros, cores, PNG das camadas, referências e anexos em data URI, molde, costuras, estado dos vértices simulados e indicação de vínculo. Rig e clipes são reconstruídos pelo programa. Caches, desfazer, tempo e câmera são transitórios. GLB é o formato de intercâmbio. A aplicação não requer Node no uso normal.
