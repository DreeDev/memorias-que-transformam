# Totem Galeria - Maratona de Inovação Senac

Aplicação web interativa em formato de totem/galeria para exibição, cadastro, edição e visualização de memórias e imagens.

Projeto desenvolvido durante a **Maratona de Inovação Senac**, conquistando o **3º lugar**.

## Arquitetura

- **Cliente-Servidor Local**: servidor HTTP em Node.js (`servidor.js`) servindo a interface web estática (HTML, CSS e JavaScript puro) e endpoints locais para envio e listagem de fotos.
- **Integração Mobile**: geração de QR Code para upload de fotos diretamente pelo celular na rede local ou via túnel (ngrok).

## Como executar

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Inicie o servidor:
   ```bash
   node servidor.js
   ```
   Ou execute `iniciar_sistema.bat` no Windows (ele instala as dependências automaticamente caso `node_modules` não exista).

## Estrutura do projeto

```text
.
├── assets/
│   ├── icon/
│   └── img/
├── css/
│   ├── mobile.css
│   └── style.css
├── js/
│   ├── dashboard.js
│   └── script.js
├── templates/
│   └── mobile.html
├── index.html
├── iniciar_sistema.bat
├── main.py
├── package.json
├── servidor.js
├── CHANGELOG.md
└── README.md
```

### Principais arquivos

- `index.html` - Interface principal da galeria e modais.
- `css/style.css` - Estilização dos cards, modais e layout do totem.
- `css/mobile.css` - Regras de responsividade exclusivas para dispositivos móveis.
- `js/script.js` - Lógica da galeria, filtros, cadastro e visualização.
- `js/dashboard.js` - Painel, métricas e exportação em PDF.
- `servidor.js` - Servidor HTTP local e integração com QR Code.
- `main.py` - Utilitário auxiliar em Python.

## Créditos das imagens

- Imagens de exemplo obtidas via Pixabay (autor `jacko-007`): https://pixabay.com/users/jacko-007-53104683/?tab=all&order=latest&pagi=2
