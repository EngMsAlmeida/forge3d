# Vida · guia para o editor e o jogo

Abra **examples/Vida.forge**, entre em **Vida** e clique em **Simular**. O exemplo está salvo após esforço intenso e com ativação manual em 100%. Para começar em repouso, use **Reiniciar**. A execução continua nas outras abas enquanto Simular estiver ligado. O arquivo guarda o estado e as fases do ciclo, mas reabre pausado. Em um projeto anterior, use **Ativar anatomia** em Vida.

## Como explorar

- Escolha Órgãos e Focar tronco. Observe batimentos, expansão dos pulmões e deslocamento do diafragma. O movimento dos rins acompanha a respiração. O volume da bexiga depende do recurso acumulado. As ondas dos intestinos usam quatro fases.
- Em Anatomia, role até o seletor de sistema. Escolha Urinário e clique em Isolar sistema. Gire o personagem para ver os rins pelas costas. Visibilidade do perfil restaura a seleção. Isolar modifica quais grupos serão exportados.
- Em Vida selecione Músculos. Arraste Ativação muscular entre 0 e 100%. Em Movimento, zere primeiro a ativação manual para comparar os lados ao caminhar. A flexão das articulações encurta e engrossa os volumes com atenuação nas extremidades. Os tendões não recebem uma solução física de forças.
- Correr e atacar elevam a demanda se o metabolismo estiver ativo. Após o esforço, pause o movimento e diminua Esforço e Ativação muscular para observar a recuperação. Comer aumenta a reserva digestiva. Beber repõe hidratação. Esvaziar libera a capacidade da bexiga.

## Grupos editáveis

| Sistema | Grupos |
| --- | --- |
| Nervoso | Encéfalo e medula espinhal |
| Respiratório | Pulmões, laringe e traqueia, diafragma |
| Circulatório | Coração, aorta e ramos, veias cavas e ramos |
| Digestório | Glândulas salivares, esôfago, estômago, fígado, pâncreas, vesícula biliar, intestino delgado, intestino grosso e apêndice |
| Urinário | Rins, ureteres e bexiga |
| Linfático | Baço, timo e linfonodos |
| Endócrino | Tireoide, suprarrenais e hipófise |
| Reprodutor | Útero e tubas, ovários, próstata e vesículas seminais |

São trinta grupos, alguns com mais de uma estrutura. Os perfis apenas sugerem visibilidade inicial. Qualquer grupo pode ser exibido em qualquer perfil. A seleção visual não desliga a lógica do metabolismo.

## Integração

Em Vida use **Estado do jogo · JSON**. O esquema forge.life.v1 guarda o estado e um catálogo por identificador estável, incluindo o osso de referência, nomes de morph targets e pares mínimo/máximo em coordenadas de repouso do personagem, metros e Y para cima. As caixas são aproximações e não acompanham a animação sozinhas. O JSON inclui itens invisíveis, mas o GLB inclui somente os selecionados para exportar. Os identificadores estão em extras.id dos nós de órgão.

O módulo [game-state.mjs](src/game-state.mjs) pode ser usado separadamente em JavaScript. Exemplo para Node.js na raiz do projeto:

```js
import { readFileSync } from 'node:fs'
import { stateFrom, step } from './src/game-state.mjs'
const record = JSON.parse(readFileSync('examples/Personagem.json', 'utf8'))
const state = stateFrom(record.state)
state.manual = 0
for (let frame = 0; frame < 600; frame++) step(state, 1/60, 0.85)
console.log(state.energy, state.fatigue, state.pulse)
```

step altera o estado recebido, com intervalo em segundos de 0 a 1 e esforço de 0 a 1. Use passos curtos e regulares. pulse e breaths representam ritmos de jogo por minuto. beat, air e gut são fases normalizadas. energy, oxygen, water, food, waste, bladder e fatigue são recursos de 0 a 1. effort, power e manual controlam o esforço mínimo, a força e a ativação muscular.

Em Exportar use GLB para preservar pesos e movimentos. O clipe Fisiologia é uma amostra cíclica de quatro segundos. Os clipes de movimento animam os músculos. Para comportamento reativo em tempo real, o jogo precisa executar a lógica e controlar os pesos de deformação. O GLB sozinho não executa JavaScript.

## Limites

Modelo visual e regras de jogo, sem uso clínico. Não representa todas as estruturas humanas nem a função individual de cada órgão. Não há circulação de fluido, conexões nervosas funcionais, simulação hormonal ou colisão completa entre órgãos. O ajustador limita os vértices à profundidade medida entre a frente e as costas da pele. Os testes cobrem perfis e fases específicas. Revise proporções extremas, superfícies côncavas e poses importadas. A folga medida ao longo de Z não é a distância mínima em todas as direções.
