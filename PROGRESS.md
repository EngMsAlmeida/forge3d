# Fase 0
Windows x64, i5-13450HX, 15,69 GiB utilizáveis (4,21 livres), RTX 3050 Laptop 6144 MiB (5777 livres), driver 621.47, CUDA anunciada pelo driver 13.5. SSD C com cerca de 549 GiB livres. Node 26.13.1, Git 2.56.1, SDK .NET 7 e 10 e csc Framework. Blender, cl, gcc e Python funcional não encontrados no PATH. Acesso npm e NuGet confirmado fora do sandbox.
Janela WinForms x64 e WebView2, Three.js local, HM08 CC0 e ONNX WASM em CPU. Sem servidor.
Fase 1 aprovada em tests/proof.txt. GLB HM08, mudança de ombros, pixel, tecido com gravidade e inferência ONNX em figura sintética. O alongamento do tecido exigiu limites adicionais.
Fase 2 · Abertura, viewport e ciclo em memória de parâmetros e GLB com olhos aprovados. Abas adicionais em desenvolvimento.
Fase 3 · Pintura UV, camadas e GLB com decalque
Fase 4 · Inferência CPU em render do avatar e reimportação do relevo
Fase 5 · Dois painéis, costuras e ida e volta de SVG e DXF
Fase 6 · Simulação Verlet com restrições e persistência do tecido
Fase 7 · Rig corporal, quatro ciclos e peças independentes
Fase 8 · Exportação modular e redução por células. Revisar movimento da raiz e interseções
Fase 9 · Raiz e pesos corrigidos na pose de teste. Worker cancelável, estampas, salvamento nativo e reabertura do disco. Abertura normal verificada. Versão 0.1 com limites em KNOWN_LIMITATIONS.md.

## 0.2
Novo pipeline em src/fit.js e src/pose-worker.js. A segunda execução na mesma janela travou com o runtime compartilhado. Isolamos chamadas em Workers descartáveis e limitamos máscaras à GPU após reproduzir erro de canal na CPU. O WebView2 escolhia a Intel UHD. Com preferência por alto desempenho, os dois contextos de teste identificaram a RTX 3050. Adicionamos perfis, anatomia interna e instalação local de pesos com hash fixo.

## Versão 0.3

Integração do esqueleto ilustrativo, músculos, órgãos, gordura, pele e roupas. A primeira malha de saia atravessava as coxas. A correção por elipses ampliadas deixou folgas excessivas. A versão seguinte usa limites direcionais calculados da pele e mede a cobertura da saia em seções transversais. A suíte valida perfis, movimentos, persistência e arquivos modulares.

## Versão 0.4

A versão 0.3 foi publicada no GitHub Releases e o digest SHA-256 foi conferido. Corrigimos a projeção dos rins e o excesso de expansão pulmonar observado no teste dinâmico. A aba Vida usa recursos normalizados de jogo e canais de deformação articulados. A validação inclui contenção em repouso e movimento, arquivos GLB e módulo de simulação independente. A documentação está em VIDA.md e TEST_REPORT.md.
