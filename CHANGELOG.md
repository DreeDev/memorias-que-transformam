# Changelog

## [1.0.1]

### Corrigido
- Ajustado `.card-img` e `.modal-ver img` em `css/style.css` de `object-fit: cover` para `object-fit: contain` com fundo `var(--azul-claro)`, garantindo que todas as imagens apareçam inteiras tanto nos cards fechados do totem quanto no modal aberto.
- Corrigido vazamento de texto no card de memórias mais visitadas em `js/dashboard.js` (`min-width: 0`) e no grid de `index.html` (`minmax(0, 1fr)`).
- Corrigido vazamento do card de Acervo Oficial na adição manual no modo mobile em `css/mobile.css`.
- Adicionado scroll suave para o topo ao salvar uma nova memória em `js/script.js`.
- Atualizado `iniciar_sistema.bat` para executar `npm install` automaticamente caso `node_modules` não exista, e substituído o domínio pessoal do ngrok por um placeholder genérico.

### Alterado
- Renomeada a pasta `assets/icons` para `assets/icon` e atualizadas todas as referências em `index.html` e `js/script.js`.
- Substituídas as imagens de exemplo em `js/script.js` pelas 6 fotos da pasta `assets/img/` com novas legendas e categorias.
- Removidas referências institucionais de Sesc/Senac da interface em `index.html`, `js/script.js` e `js/dashboard.js`, mantendo o título **Memórias que Transformam**.

### Adicionado
- Arquivo `css/mobile.css` exclusivo para responsividade em dispositivos móveis.
- Arquivo `.gitignore` para ignorar `node_modules/`, runtime portátil do Node, `__pycache__/`, executáveis `.exe`, `uploads/`, `data/`, `docs/` e arquivos `.env`.
- Documentação slim em `README.md` com créditos das imagens (Pixabay) e registro da conquista do 3º lugar na Maratona de Inovação Senac.
- Arquivo `CHANGELOG.md`.

## [1.0.0]

- Versão Atual do Totem Galeria - Maratona de Inovação Senac.
