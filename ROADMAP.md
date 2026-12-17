# Roadmap

- **0.1**: base de navegação, abas simples, tela inicial e motor Chromium.
- **0.1.1**: interface compacta, ícones reais nos atalhos, favicons nas abas e wallpaper local.
- **0.2**: reordenação de abas, interface minimalista e seleção de cores.
- **0.2.x**: grupos de abas.
- **0.3**: página inicial com configurações de atalhos, relógio e opções avançadas de wallpaper.
- **0.4**: configuração de disposição das abas e botões e temas avançados.
- **0.5**: modo anônimo com sessão separada e não persistente.
- **0.6**: gerenciamento de memória, modos econômico/equilibrado/alto desempenho e meta aproximada de RAM.
- **0.7**: robustez, permissões, testes de segurança e experiência de uso.
- **1.0 experimental**: instalação no Windows; empacotamento e testes para Linux/macOS.

## Critérios

Cada versão deve compilar, ter testes para a lógica relevante, ser testada manualmente e ser revisada antes de entrar na branch principal. A segurança dos processos e a atualização do Electron têm prioridade.
Nunca buscar um limite rígido de RAM que cause encerramento inesperado do navegador.
