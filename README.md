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
