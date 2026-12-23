# Anatomia por camadas · 0.3

Para explorar a cena pronta, abra **examples/Camadas.forge** e clique em **Anatomia**. Em um projeto novo, marque **Anatomia por camadas**. Para preservar o fluxo da versão anterior, o recurso começa desligado em arquivos antigos.

| Vista | Conteúdo |
| --- | --- |
| Dividido | Músculos de um lado e ossos com órgãos do outro. Mova a linha de corte. |
| Ossos | Representação geométrica do crânio, coluna, arcos costais, cintura pélvica e membros. O rig de controle continua com 18 ossos. |
| Músculos | Volumes pareados de músculos, feixes e inserções ilustrativas. Mude a massa geral e o volume dos braços e pernas. |
| Órgãos | Oito grupos ligados a cabeça, tórax, coluna e pelve. Role o painel para alterar a visibilidade e a escala individual. |
| Gordura | Superfície subcutânea com gradação de cor. Ajuste a distribuição geral, abdominal e no quadril. |
| Pele | Superfície externa com o atlas UV e as camadas de pintura originais. |
| Roupa | Superfície externa, peças e acessórios. Crie uma peça em Moda e ajuste a folga em milímetros. |

As vistas de inspeção usam o modo **Material**. A opacidade da pele e a linha divisória são recursos de visualização. Para definir o conteúdo exportado, use as caixas da cena à esquerda e a seleção em Exportar. Em Movimento, o seletor de vista permite assistir aos clipes por camada. Ao exportar isoladamente uma camada articulada, o GLB inclui uma cópia do esqueleto.

## Ajustes

Os perfis são sugestões artísticas. Todos os parâmetros estão disponíveis em todos os perfis e não representam medidas fisiológicas. Feminino destaca quadril, pernas e tecido adiposo. Masculino destaca braços, massa e distribuição abdominal. Neutro parte dos valores centrais. Mudar de perfil redefine proporções e composição e mantém a altura. Restaurar composição redefine somente os parâmetros da camada.

Os valores em porcentagem são multiplicadores visuais. A pele e a superfície adiposa compartilham topologia, pesos e UV. A espessura é aproximada por deslocamento ao longo das normais. Não há preenchimento volumétrico entre superfícies. O esqueleto anatômico e os músculos são formas procedurais simplificadas com segmentos rígidos. O ciclo Respirar inclina o tórax com os órgãos vinculados. Não há contração muscular física, expansão pulmonar ou finalidade médica.

## Vestuário

O ajustador estima seções transversais da pele em repouso e projeta as partículas da roupa para fora dessas seções, mantendo os moldes. A folga é adicional. Tecidos muito apertados podem esticar. O ajuste não substitui a revisão dos moldes. Em Movimento, use Transferir pesos à roupa após simular. A colisão não é recalculada em cada quadro de animação. Confira poses extremas e regiões onde a pele ou as formas internas possam atravessar outros componentes.

## Atualização 0.4

Os oito grupos originais foram ampliados para trinta grupos e há deformação local dos músculos. As limitações de movimento descritas acima referem-se à versão 0.3. Leia [Vida](VIDA.md) para o catálogo atual e as regras de simulação.
