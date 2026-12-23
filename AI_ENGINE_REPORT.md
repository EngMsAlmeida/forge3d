# Geração local
O [Depth Anything V2 Small](https://github.com/DepthAnything/Depth-Anything-V2) na [conversão quantizada](https://huggingface.co/onnx-community/depth-anything-v2-small) estima profundidade relativa. Normalização RGB em 518 × 518, inferência em CPU WASM e amostragem sobre 151 × 151 vértices. A foto original vira textura. A amplitude de relevo é arbitrária, até 0,24 m para um plano de 1 m de altura. O resultado não conhece escala real, fundo, superfícies ocultas, UV anatômico ou esqueleto. Geração cancelável por término do worker. O resultado é salvo como GLB independente.

## Triagem técnica
Valores de referência dos projetos, sem benchmarks locais dos cinco motores volumétricos. Apenas o relevo foi executado. A GPU tinha 5777 MiB livres na inspeção e Python funcional, compilador C++ e toolkit CUDA não foram confirmados.

- [TripoSR](https://github.com/VAST-AI-Research/TripoSR) reconstrói objeto de vista única e pode assar textura. O projeto informa cerca de 6 GB na configuração padrão e MIT para código e modelos. Margem insuficiente para presumir execução estável.
- [Stable Fast 3D](https://github.com/Stability-AI/stable-fast-3d) produz GLB de uma vista. Cerca de 6 GB por padrão, Windows experimental, exige compilador e combinação compatível de PyTorch e CUDA. Avaliar licença Stability antes de integrar pesos.
- [InstantMesh](https://github.com/TencentARC/InstantMesh) usa imagens sintetizadas de várias vistas a partir de uma entrada. Código Apache 2.0. Memória no Windows, pesos e licenças de componentes derivados não validados.
- [Hunyuan3D 2](https://github.com/Tencent-Hunyuan/Hunyuan3D-2) separa forma e textura. Referência de 6 GB apenas para forma e 16 GB com textura. Há variante multivista. Termos Tencent pendentes de revisão por versão.
- [TRELLIS](https://github.com/microsoft/TRELLIS) tem opções de representação e condicionamento por imagens, referência de 16 GB em Linux e Windows sem teste pleno no projeto. Pesos e dependências não auditados para distribuição.

A triagem não compara qualidade, tempo ou direitos comerciais de saídas que não foram geradas. Ajustar a HM08 exigiria correspondências anatômicas confiáveis, regularização da deformação e validação de superfícies não vistas. O relevo não fornece esses dados. Não há transferência automática ou IA de texturas.

## 0.2 · Ajuste corporal completo por referência
O [Pose Landmarker do Google](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js) é executado em um Worker local por chamada. O pipeline usa os pontos previstos para normalizar distâncias pelo comprimento do tronco. Com a máscara, mede larguras em níveis do tronco e transfere cores por projeção frontal UV. O corpo continua paramétrico e é rearticulado com 18 ossos. Altura absoluta e perfis dependem do usuário. Sem detecção suficiente a ação é recusada.

A via GPU usa WebGL2 com preferência por alto desempenho e não requer CUDA ou Python. Na CPU, a máscara retornou uma incompatibilidade no ImageFrame da biblioteca, então o modo CPU utiliza apenas landmarks. Não confundir esses tempos com os de um modelo de difusão tridimensional. Não são inferidos órgãos, gênero, cabelo ou superfícies ocultas.

O modelo de pose é opcional, independente do modelo de relevo. O download do Google, iniciado em Criar, não envia fotos e verifica a integridade antes de gravar o arquivo. A análise não exige acesso à rede.
