# FORGE 3D · Character Studio 0.3

**Criação de personagens para Windows x64 com processamento local.** Use uma foto frontal para ajustar um humanoide completo com UV e esqueleto. Pinte a superfície, crie peças de roupa e leve o resultado para outro editor em GLB.

[Versão anterior 0.2 para Windows](https://github.com/EngMsAlmeida/forge3d/releases/tag/v0.2.0) · [Manual em português](USER_GUIDE.md) · [Testes](TEST_REPORT.md) · [Limitações](KNOWN_LIMITATIONS.md)

![Vista dividida da anatomia em camadas](tests/layers.png)

**Explore a versão 0.3** abrindo [Camadas.forge](examples/Camadas.forge) e clicando em Anatomia. Em um projeto novo, marque Anatomia por camadas. Alterne entre osso, músculo, órgãos, gordura, pele e roupa. As camadas compartilham o rig e podem ser exportadas separadamente.

[Guia das camadas](ANATOMY.md) · [Exemplo 3D completo](examples/layers.glb) · [Captura da roupa](tests/wear.png)

## Comece em cinco passos

1. Para usar a versão 0.3, clone a branch main em uma pasta gravável e abra **FORGE3D.exe**. Mantenha as DLLs e a pasta app ao lado do executável.
2. Em **Criar**, use **Baixar modelo do Google** se o modelo de pose estiver ausente. O aplicativo confere o SHA-256 antes da instalação. Só esse download precisa de rede.
3. Em **Corpo**, escolha um perfil inicial. Em **Criar**, carregue uma vista frontal, em pé, com cabeça e pés visíveis e braços afastados.
4. Clique em **Gerar personagem 360°**. O modelo estima pontos corporais e silhueta. Algoritmos locais ajustam a base HM08 e preservam o rig. A projeção de cor frontal é opcional. As costas seguem a base. A função não recria a identidade, o cabelo ou as roupas da pessoa.
5. Ajuste o resultado, salve o projeto portátil com **Ctrl+S** e use **Exportar → GLB**. Para abrir uma cena pronta, experimente [Atlas.forge](examples/Atlas.forge).

## Ferramentas

| Área | O que você pode fazer |
| --- | --- |
| Corpo | Alternar perfis neutro, feminino e masculino e editar as proporções individualmente |
| Anatomia | Inspecionar oito grupos de órgãos ilustrativos, mudar a escala e controlar visibilidade |
| Textura | Pintar em 3D e UV com camadas e decalques |
| Moda | Editar painéis, costurar, simular e aplicar estampas |
| Acessórios e movimento | Posicionar objetos, visualizar o esqueleto e testar quatro ciclos |
| Exportar | Validar GLB, exportar peças separadas e gerar uma cópia reduzida |

![Camada de anatomia ilustrativa](tests/organs.png)

## Desenvolvimento

Requer Windows x64, PowerShell 7, Node.js, .NET Framework e WebView2. Para compilar um clone, execute os comandos em PowerShell na raiz.

```powershell
npm.cmd ci --ignore-scripts --no-audit
./build.ps1
.\FORGE3D.exe
```

A compilação copia o runtime do MediaPipe de node_modules. O executável 0.3 e as bibliotecas já estão na raiz da branch main. A release v0.2.0 é anterior à anatomia por camadas. Leia [Compilação](BUILD.md) e [Arquitetura](ARCHITECTURE.md).

## Privacidade e direitos

Fotos são processadas localmente e ficam incorporadas nos projetos salvos. Não publique um .forge que contenha fotos privadas. Os exemplos usam renderizações próprias. As formas internas são ilustrações artísticas sem uso médico.

Consulte [dependências](THIRD_PARTY_LICENSES.md), [modelos](MODEL_LICENSES.md), [malha corporal](BODY_ASSET_LICENSES.md) e [uso comercial](COMMERCIAL_USE_REPORT.md). O repositório público não atribui automaticamente uma licença de redistribuição ao código próprio.
