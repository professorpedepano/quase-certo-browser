<p align="center">
  <img src="assets/icon.png" width="92" alt="Ícone do Quase Certo">
</p>

<h1 align="center">Quase Certo Browser</h1>

<p align="center">Navegador experimental • Chromium • Electron • React • TypeScript</p>

Um navegador desktop experimental baseado em Chromium, feito para estudar programação e se divertir com amigos. Esta é a versão **0.2.0**: a primeira base funcional, não um substituto seguro e completo para seu navegador principal.

## Rodar localmente

Requer Node.js 22.12+ (recomendamos a edição LTS atual), npm e Git. O Electron disponibiliza binários para Windows, Linux e macOS suportados.

~~~sh
git clone https://github.com/professorpedepano/quase-certo-browser.git
cd quase-certo-browser
npm install
npm run dev
~~~

No PowerShell do Windows, se o comando `npm` apresentar um erro de política de execução, use `npm.cmd install` e `npm.cmd run dev`.

O comando `dev` compila e abre o aplicativo; por enquanto não há hot reload.

## O que tem nesta versão

- Páginas HTTP(S) renderizadas com Chromium de verdade.
- Barra de endereço, pesquisa, voltar, avançar, recarregar e interromper.
- Múltiplas abas (até 30), reordenáveis por arrastar e soltar ou Alt+Shift+setas quando a guia está focada; lazy loading e descarte ao fechar.
- Página de nova aba com relógio, atalhos com ícones de marca e wallpaper personalizado (PNG, JPG ou WebP até 12 MB), armazenado somente no computador.
- Favicons de abas quando o site disponibiliza uma imagem raster de mesma origem; ícone genérico de site como fallback.
- Escolha do buscador na primeira utilização, salva localmente.
- Interface minimalista em grafite, temas por cores predefinidas, hexadecimal e círculo cromático, com prévia e persistência local.
- Mensagens de carregamento e falha.
- Ícone temporário triangular dourado para a interface, janela e barra de tarefas; PNG e ICO em `assets/`.
- Atalhos Ctrl/Cmd+T, W, L e R.

## Arquitetura

- `src/main/`: processo principal do Electron; gerencia janela, abas e conteúdo web.
- `src/main/preload.ts`: ponte IPC de escopo limitado entre a interface e o processo principal.
- `src/renderer/`: interface local em React, TypeScript e CSS, com ícones Lucide e marcas dos atalhos via React Icons.
- `src/shared/`: modelos e validação de endereços.
- `tests/`: testes da interpretação de endereços e das regras de protocolos.

A interface local nunca recebe conteúdo de sites externos. Cada site é aberto em uma `WebContentsView` com sandbox e isolamento de contexto, sem Node.js nem preload. A navegação da barra de endereço é validada no processo principal; permissões de sites e downloads permanecem bloqueados. HTTP não é criptografado. Não desative verificações de certificado.

## Verificar alterações

~~~sh
npm run typecheck
npm test
npm run build
~~~

Valide também manualmente: abrir um site, pesquisar, abrir e fechar abas, navegar para trás/à frente, redimensionar a janela, criar nova aba, testar um endereço inválido, importar/restaurar um wallpaper e reiniciar o navegador para verificar a persistência; arrastar abas e aplicar uma cor personalizada.

## Limitações e próximos passos

Esta versão ainda não possui grupos de abas, modo anônimo, personalização avançada de atalhos, downloads, extensões, gestor de memória ou instaladores. Algumas aplicações web que dependem de permissões, pop-ups especiais ou autenticação podem não funcionar. Não use para senhas importantes, operações bancárias ou outras tarefas sensíveis. O instalador e a licença de código aberto serão definidos posteriormente.
Veja [ROADMAP.md](ROADMAP.md).
