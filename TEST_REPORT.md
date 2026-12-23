# Testes de integração · 0.3

O FORGE3D.exe executou a suíte local no Windows com a RTX 3050 Laptop 6 GB identificada pelo contexto gráfico de renderização e pelo Worker de IA. Pico amostrado de 513 MiB na placa inteira e 937 MiB na soma dos conjuntos de trabalho do host e processos WebView2. Não são medições de alocação exclusiva. O processamento de imagem continua funcionando na GPU e na CPU.

- Aumento do tecido adiposo alterou a superfície e o contorno da roupa. A imagem da pintura permaneceu idêntica.
- O teste de cobertura mede a inclusão dos vértices próximos a 25 anéis horizontais da saia em repouso. Foram 521 verificações no perfil neutro, 509 no feminino e 522 no masculino, sem pontos fora do contorno na amostra final. Isso não garante ausência de interseções entre triângulos ou durante o movimento.
- Amostras de vértices de ossos, musculatura, gordura, pele e roupa se deslocaram no ciclo Caminhar. Os pulmões acompanharam o tórax em Respirar. O arquivo Camadas.forge foi reconstruído a partir do estado serializado.
- Reimportação do GLB completo com 193.680 triângulos, 14 malhas com pesos, dois mapas, quatro clipes e zero faces degeneradas detectadas. Os arquivos de ossos, musculatura, gordura e órgãos também foram reimportados individualmente com skin e animações.
- Capturas de verificação em [vista dividida](tests/layers.png), [ossos](tests/bone.png), [músculos](tests/muscle.png), [gordura](tests/fat.png) e [roupa](tests/wear.png).

Os dados em tests/results.txt, tests/ram.csv e tests/vram.csv correspondem à versão 0.3. As medições abaixo registram as versões anteriores.
# Testes de integração · 0.2

Suíte executada pelo FORGE3D.exe no notebook com RTX 3050 Laptop de 6 GB. O viewport e o Worker de pose identificaram NVIDIA via ANGLE e Direct3D 11. A análise com pose e máscara levou 3,856 s numa rodada e 0,567 s na rodada final. Em CPU, apenas pontos corporais levaram 0,315 s na rodada final. São tempos de análise da imagem, excluindo montagem do atlas, exportação e interface.

Amostras finais atingiram 895 MiB de soma dos conjuntos de trabalho do host e WebView2 e 318 MiB globais na placa NVIDIA. Não são limites garantidos ou alocação exclusiva do aplicativo. A amostragem pode perder picos. Dados em [results.txt](tests/results.txt), [ram.csv](tests/ram.csv) e [vram.csv](tests/vram.csv).

| Verificação | Evidência |
| --- | --- |
| Ajuste corporal | Render próprio frontal como entrada, alteração de parâmetros, 293.358 amostras de pintura UV e reimportação de [person.glb](examples/person.glb) com skin e mapa |
| Repetição | GPU seguida de CPU na mesma sessão, ajuste revertido e imagem vazia recusada |
| Perfis | Três larguras distintas na malha com os perfis iniciais |
| Órgãos | Oito grupos reabertos, um oculto no exemplo, sete visíveis exportados com 49.476 triângulos |
| Regressão | Persistência no disco, pintura, decalque, relevo, costuras, física, pesos, animações, exportação modular e LOD passaram |
| Instalação | Processo --verify-install isolado sem pesos baixou o arquivo oficial e retornou código 0. SHA-256 confirmado |

A suíte não mede semelhança com fotografias reais, precisão anatômica ou qualidade da reconstrução de superfícies invisíveis. A seleção de pose não foi validada em outras máquinas. Os registros abaixo são históricos e os arquivos de medição em tests correspondem à rodada mais recente.
# Testes Windows · 0.1
O executável da raiz foi aberto no Windows em modo normal, janela FORGE 3D | Character Studio respondendo após 5 s. A suíte --test abriu o mesmo binário com perfil separado e gerou capturas WebView2, examples e tests/results.txt. Os testes chamam funções reais dentro da janela. Não automatizam toda a interação por mouse ou as caixas de diálogo nativas.

| Caso | Evidência e alcance |
| --- | --- |
| A | Alteração de ombros detectada nos vértices. Projeto completo gravado, lido do disco e reconstruído. GLB reimportado. |
| B | Interseção UV, pincel, nova camada, decalque PNG, metalizado e conferência de pixel após reimportar o GLB. |
| C | Inferência real em render próprio, 3,442 s na rodada final, 45.000 triângulos. Confirmada apenas a superfície frontal. |
| D | Dois painéis, larguras editadas, SVG/DXF de ida e volta, costuras laterais ativas, estampa, simulação e roupa reaberta. Ponto Y passou de 0,726923 para 0,718165 m em 70 passos. Sem curvas livres. |
| E | Acessório simples, corpo e roupa com deformação medida. GLB de 32.624 triângulos, 2 mapas e 2 skins com 4 clipes. Raiz fixa. Interpenetração possível em poses extremas. |
| F | GLBs de corpo 26.756 triângulos, roupa 2.496 e acessório 12. Reimportados separadamente. Redução corporal a 13.239 com célula de 12 mm. Sem certificação em engine. |
| G | Caminho acentuado com espaços, rejeição de projeto inválido e cancelamento da inferência. Faltam testes deliberados de OOM, dependências ausentes, queda durante gravação, recuperação após falha e falhas forçadas dos motores. |

Amostras em tests/ram.csv somam working sets do host e processos WebView2, incluindo possíveis páginas compartilhadas. Máximo observado de 1160 MiB durante a suíte. tests/vram.csv registrou 0 MiB de uso global da NVIDIA nas amostras finais. Não mede memória compartilhada da GPU integrada nem permite atribuir consumo por processo. Inferência em CPU.

Capturas em tests/body.png, paint.png, depth.png, cloth.png e rig.png. A prova inicial indicou alongamento excessivo do tecido. Foram adicionados limites de distância. Revisão visual posterior encontrou influência do braço no quadril e movimento da raiz. Ambos foram corrigidos na pose testada. A contagem de faces degeneradas usa área geométrica e não atesta ausência de interseções.
