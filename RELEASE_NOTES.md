# 0.4 · Vida e anatomia interna

- Ajuste da posição dos rins e contenção baseada na superfície de cada corpo.
- Catálogo ampliado de oito para trinta grupos com filtro por sistema e visibilidade editável.
- Contração muscular, batimento, expansão pulmonar e ondas digestivas por deformação de vértices.
- Estado de jogo persistente, exportação JSON e módulo JavaScript independente.
- Compatibilidade com projetos anteriores e novo exemplo Vida.forge.

[Guia da versão 0.4](VIDA.md). Os sistemas são simplificações artísticas para jogos.
# 0.3 · Anatomia por camadas

Abra examples/Camadas.forge e selecione Anatomia. Para começar do zero, marque Anatomia por camadas no mesmo painel.

- Ossos, músculos, órgãos, gordura, pele e roupas com rig compartilhado e vista dividida.
- Oito controles de composição com valores iniciais e ordem de edição conforme o perfil.
- Ajuste da roupa pelo contorno de repouso, com folga em milímetros.
- Reimportação de GLB completo e de camadas independentes. Projetos anteriores continuam com o modo antigo até a ativação.

As formas internas são ilustrações. Confira penetrações em poses extremas. A superfície subcutânea não constitui uma simulação de tecido biológico. O modelo de pose permanece opcional e é baixado diretamente do Google em Criar.

# 0.1 · Protótipo para Windows
Inclui criação manual, pintura, relevo por IA, vestuário básico, simulação, equipamento, rig e exportação. O perfil de uso mínimo foi testado localmente. As funções de vestuário e movimento são experimentais. Veja TEST_REPORT.md e KNOWN_LIMITATIONS.md antes de planejar produção.

# 0.2 · Personagens por referência

- Ajuste do corpo em 360° por pose e silhueta. Projeção opcional de cor frontal em nova camada.
- Processamento local em GPU com caminho alternativo em CPU. Cancelamento e reversão do ajuste.
- Três perfis corporais configuráveis e sete controles adicionais.
- Oito grupos de órgãos ilustrativos com opacidade externa, escala, visibilidade e exportação.
- Compatibilidade com projetos 0.1. O relevo por profundidade continua disponível.
- Pacote público com instalação opcional do modelo de pose do Google e verificação de integridade.

Use uma imagem frontal e de corpo inteiro. A ferramenta estima proporções relativas. As superfícies não observadas são completadas pela malha base.
