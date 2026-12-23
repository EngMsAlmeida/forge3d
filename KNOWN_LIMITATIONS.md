# Limitações
- Uma topologia corporal compartilhada pelos três perfis. Não há cabelo, dentes separados, morfos faciais detalhados ou ajuste por IA.
- O motor de profundidade gera um relevo frontal. Não há reconstrução fechada de personagem, remoção automática de fundo ou fusão de vistas.
- Atlas corporal com camadas de cor. Sem máscaras, grupos, pintura de normais, canais PBR completos ou pintura direta em roupas.
- Apenas uma roupa de dois painéis por projeto. CAD restrito, sem curvas livres, recortes ou costuras arbitrárias. Colisão aproximada. Há risco de interpenetração, especialmente ao correr. Refaça o ajuste após mudar proporções.
- Equipamentos estáticos. Rig experimental. Sem FBX, certificação de engines, retopologia ou baking. Redução pode introduzir fendas. Objetos importados complexos podem perder materiais e animações.
- Sem histórico persistente, lista de recentes, desfazer global ou confirmação ao fechar a janela. Salve antes de abrir outro projeto. A recuperação automática tem limite de armazenamento.
- Sem instalador, assinatura digital ou runtime WebView2 embutido. Não houve ensaio de distribuição em outra máquina. O monitor de memória executa em modo de teste. Use somente projetos e recursos confiáveis.

## Atualização 0.2
O ajuste automático por IA agora existe sobre uma base compartilhada. Não há reconstrução volumétrica livre, estimativa de altura absoluta, identidade facial ou reconstrução das costas. A projeção pode duplicar sombras ou deslocar olhos e articulações. O modo CPU não oferece segmentação ou projeção. Órgãos são estilizados, estáticos e sem simulação biológica. A anatomia interna pode atravessar a superfície em escalas extremas.


## Versão 0.3

No modo de camadas os órgãos acompanham os segmentos do rig. O modo básico da versão anterior preserva os órgãos estáticos. A anatomia é aproximada, sem reconstrução interna por imagem. Volumes internos podem se sobrepor entre si ou atravessar a superfície, especialmente nas proporções extremas. As vistas de inspeção usam o modo Material. O contorno da roupa foi avaliado em repouso, sem validação de colisão contínua em movimento.

## Versão 0.4

Há contração muscular por deformação geométrica e uma simulação simplificada de recursos. A cobertura dos trinta grupos é parcial e os dados não têm validade clínica. Os testes de contenção verificam a profundidade da pele, sem resolver colisões entre componentes. Uma estrutura visível por transparência não implica que esteja fora da pele. Não há integração certificada com motores externos.
