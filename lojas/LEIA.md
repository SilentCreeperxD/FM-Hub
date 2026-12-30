# Lojas: o que está preparado

## Formulário de opinião (por criar)
Google Forms ou outro, **sem** recolher emails e sem pedir ficheiros. Depois, pôr o endereço em `fonte/js/28-opiniao.js`.

Título: **FM HUB: erros e ideias / bugs and ideas**
Texto de abertura: "Não escrevas nomes nem envies saves ou ficheiros. / Don't include names, saves or files."

1. O que queres dizer? / What is it about? (Erro / Bug · Ideia / Idea · Não percebi algo / Something was unclear)
2. O que aconteceu, ou o que gostavas? / What happened, or what would you like? (texto longo, obrigatório)
3. Onde o usaste? / Where? (Android · iPhone · Computador / PC)
4. Versão da app (no canto do menu inicial) / App version (opcional)

## Sync na Microsoft Store (MSIX)
- `msix/empacotar.ps1` faz o pacote no Windows; `msix/experimentar.ps1` assina-o com um certificado de teste, instala e abre.
- O GitHub faz os dois em Actions → Pacote da loja (`.github/workflows/loja.yml`).
- Instalado como pacote, o Sync não se atualiza sozinho e cria os ficheiros em `%LOCALAPPDATA%\FM HUB Sync`.
- Para submeter: criar a conta, reservar o nome e passar ao `empacotar.ps1` os três valores de Product identity
  (`-Nome`, `-Editor`, `-NomeEditor`). O pacote vai sem assinar: a loja assina-o.

### Texto para a ficha
Descrição curta: Lê o teu save do Football Manager, só em leitura, e passa o plantel para o FM HUB no telemóvel.
Justificação de `runFullTrust`: "Win32 console app that reads the user's game save (read only) and serves it on the local network to the user's own phone."
Privacidade: https://silentcreeperxd.github.io/FM-Hub/privacidade.html (depois de publicada).
O nome e os textos ainda dependem da decisão sobre as marcas.
