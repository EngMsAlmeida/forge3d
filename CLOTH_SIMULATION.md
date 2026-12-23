# Simulação
Solver próprio em JavaScript. Duas grades de 25 × 27 partículas com UV, interpolação linear do perfil, integração de Verlet amortecida, vínculos estruturais, diagonais, limites de alongamento e cinco iterações de projeção por passo. As costuras ligam pares de bordas com distância alvo zero. O topo é fixo. A colisão usa um volume elíptico aproximado com estreitamento na cintura. A simulação pausa após 240 passos.

Não há autocolisão, atrito físico calibrado, recorte de mangas ou garantia de ajuste. O número de passos por segundo depende da taxa de exibição. Edite a altura ao alterar o corpo. Simular novamente desfaz a transferência de pesos.
