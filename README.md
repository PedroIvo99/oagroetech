# Agro é Tech

Aplicativo web para acompanhar operações de compra e venda de animais, parcelas, despesas, eventos e obrigações por sócio.

## O que foi preparado

O código original foi organizado como um projeto React com Vite. A interface e as funcionalidades existentes foram preservadas. O armazenamento específico do ambiente original foi adaptado para `localStorage`, permitindo que o projeto seja executado em uma hospedagem web comum.

## Como executar no computador

É necessário ter Node.js instalado. Dentro desta pasta, execute:

```bash
npm install
npm run dev
```

Depois, abra o endereço mostrado pelo Vite no navegador.

Para gerar a versão de produção:

```bash
npm run build
```

## Publicação no GitHub

O repositório de destino é `https://github.com/PedroIvo99/oagroetech`. A pasta do projeto deve ser enviada para a branch `main`, mantendo `package.json`, `index.html` e a pasta `src`.

## Próxima etapa

O armazenamento atual funciona no navegador de cada dispositivo. Para que Pedro, Anderson, Rubens e os demais sócios vejam os mesmos dados em celulares diferentes, será necessário adicionar autenticação e um banco de dados compartilhado.

## Instalar pelo Chrome

Depois que a nova versão for publicada no GitHub Pages, abra o endereço do aplicativo no Chrome. No computador, use o menu de três pontos e escolha **Transmitir, salvar e compartilhar → Instalar página como app**, quando essa opção aparecer. Em algumas versões do Chrome, ela aparece como um ícone de instalação no lado direito da barra de endereço.

No Android, abra o aplicativo no Chrome, toque nos três pontos e escolha **Adicionar à tela inicial** ou **Instalar aplicativo**. Confirme o nome Agro é Tech. O atalho usará a nova logomarca e abrirá o aplicativo em uma janela própria.

No iPhone ou iPad, abra o endereço no Safari, toque em **Compartilhar**, escolha **Adicionar à Tela de Início** e confirme. O Chrome no iOS não oferece exatamente o mesmo processo de instalação de PWA que o Android; nesse caso, o Safari é o caminho mais confiável.

Se a opção de instalação não aparecer, abra o site diretamente pelo endereço HTTPS do GitHub Pages, faça uma atualização forçada da página e confirme que o workflow de publicação terminou com sucesso na aba **Actions**.
