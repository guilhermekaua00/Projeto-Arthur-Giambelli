<?php
// Uso (no terminal, dentro da pasta do projeto):  php api/gerar-senha.php "NOVA-SENHA"
// Imprime o hash para colar em api/config.php. Só roda na linha de comando.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
$senha = $argv[1] ?? '';
if (strlen($senha) < 12) { fwrite(STDERR, "Use uma senha com 12 caracteres ou mais.\n"); exit(1); }
echo password_hash($senha, PASSWORD_DEFAULT), "\n";
