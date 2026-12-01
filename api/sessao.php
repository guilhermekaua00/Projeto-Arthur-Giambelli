<?php
// GET: diz se há login. POST: entra (senha). DELETE: sai.
declare(strict_types=1);
require __DIR__ . '/lib.php';
iniciar_sessao();

$metodo = $_SERVER['REQUEST_METHOD'];

if ($metodo === 'GET') {
    $logado = !empty($_SESSION['admin']);
    json_out(['logado' => $logado, 'csrf' => $logado ? (string)$_SESSION['csrf'] : '']);
}

if ($metodo === 'POST') {
    limitar_tentativas();
    $senha = (string)(corpo()['senha'] ?? '');
    if (!password_verify($senha, (string)config()['hash'])) {
        registrar_falha();
        usleep(400000);   // atrasa quem tenta adivinhar a senha
        erro('Senha incorreta.', 401);
    }
    limpar_falhas();
    session_regenerate_id(true);
    $_SESSION['admin'] = true;
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    json_out(['logado' => true, 'csrf' => $_SESSION['csrf']]);
}

if ($metodo === 'DELETE') {
    exigir_admin();
    $_SESSION = [];
    session_destroy();
    json_out(['logado' => false]);
}

erro('Método não permitido.', 405);
