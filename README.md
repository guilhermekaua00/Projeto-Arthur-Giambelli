# Corporação Musical Arthur Giambelli

Site da banda (Limeira, SP). HTML, CSS e JavaScript no front-end; PHP no back-end, só para a agenda e para o login do painel. Não usa banco de dados: os eventos ficam num arquivo dentro da pasta `dados/`.

## Estrutura

- `index.html`, `historia.html`, `midias.html`, `agenda.html`, `noticias.html`, `contato.html`: páginas públicas
- `gestao-9k2xq7.html`: painel da agenda (sem link no site; o endereço só é passado para quem administra)
- `app.js`, `style.css`, `img/`: comportamento, visual e imagens
- `api/`: PHP (`sessao.php` faz login e logout, `eventos.php` lista e altera eventos, `config.php` guarda o hash da senha)
- `dados/`: onde o PHP grava os eventos. Precisa de permissão de escrita no servidor

## Rodar no computador

Precisa do PHP 7.4 ou mais novo. Na pasta do projeto:

    php -S localhost:8000

Abra http://localhost:8000. O painel fica em http://localhost:8000/gestao-9k2xq7.html.

## Trocar a senha do painel

    php api/gerar-senha.php "UMA-SENHA-LONGA-AQUI"

O comando imprime um hash. Cole no lugar do valor de `hash` em `api/config.php`. A senha em si não vai para o repositório nem para o site, só o hash.

## Publicar numa hospedagem PHP

1. Crie a conta e o site na hospedagem (ver "Hospedagem" abaixo).
2. Envie todos os arquivos para a pasta pública (`htdocs` ou `public_html`) por FTP ou pelo gerenciador de arquivos do painel. Não precisa enviar `.git` nem `README.md`.
3. Confirme que a pasta `dados/` aceita escrita (permissão 755 ou 775; se o painel não conseguir salvar, tente 777 só nessa pasta).
4. Ative o HTTPS gratuito (Let's Encrypt) no painel da hospedagem.
5. Entre em `https://SEU-SITE/gestao-9k2xq7.html`, cadastre um evento e confira em `agenda.html`.
6. No Google Cloud, em Credenciais, edite a chave da YouTube API e acrescente o endereço final do site nas restrições de referenciador (`https://SEU-SITE/*`). Sem isso os vídeos não carregam no site publicado.

## Hospedagem

Para PHP com gravação em arquivo, sem pagar, as opções que encontrei foram InfinityFree e Byet.host (as duas da mesma empresa, com PHP 8.3, 5 GB de disco e HTTPS gratuito). Limites do plano grátis: sem SSH, sem cron, o PHP é cortado em 10 segundos e há um teto de uso diário (cerca de 50 mil acessos por dia no InfinityFree). Para o tamanho desta banda isso sobra. Confira os termos atuais no site de cada uma antes de criar a conta, porque planos gratuitos mudam.

## YouTube

A chave e o canal ficam em `CONFIG`, no começo do `app.js`. A chave tem de estar restrita por referenciador ao domínio do site.

## Contato da banda

arthurgiambellioficial@gmail.com · WhatsApp (19) 98149-9302
