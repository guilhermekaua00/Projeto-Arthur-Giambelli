<?php
// GET: lista os eventos (público). POST, PUT e DELETE: só com o painel logado.
declare(strict_types=1);
require __DIR__ . '/lib.php';

function validar(array $b): array {
    $t = trim((string)($b['t'] ?? ''));
    $d = (string)($b['d'] ?? '');
    $h = trim((string)($b['h'] ?? ''));
    $l = trim((string)($b['l'] ?? ''));
    $u = trim((string)($b['u'] ?? ''));
    if ($t === '' || tam($t) > 120) erro('Informe o título do evento (até 120 caracteres).', 422);
    $dt = DateTime::createFromFormat('!Y-m-d', $d);
    if (!$dt || $dt->format('Y-m-d') !== $d) erro('Informe uma data válida.', 422);
    if ($h !== '' && !preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $h)) erro('Hora inválida.', 422);
    if (tam($l) > 120) erro('O local pode ter até 120 caracteres.', 422);
    if ($u !== '' && (!preg_match('#^https?://#i', $u) || tam($u) > 300 || !filter_var($u, FILTER_VALIDATE_URL))) {
        erro('O link precisa começar com http:// ou https://.', 422);
    }
    return ['t' => $t, 'd' => $d, 'h' => $h, 'l' => $l, 'u' => $u];
}

$metodo = $_SERVER['REQUEST_METHOD'];
if ($metodo === 'GET') json_out(['eventos' => ler_eventos()]);
if (!in_array($metodo, ['POST', 'PUT', 'DELETE'], true)) erro('Método não permitido.', 405);

exigir_admin();
$id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
$dados = $metodo === 'DELETE' ? [] : validar(corpo());

json_out(com_trava(function () use ($metodo, $id, $dados) {
    $ev = ler_eventos();
    $achou = null;
    foreach ($ev as $i => $e) if ((int)$e['id'] === $id) $achou = $i;

    if ($metodo === 'POST') {
        $novo = 1;
        foreach ($ev as $e) $novo = max($novo, (int)$e['id'] + 1);
        $ev[] = ['id' => $novo] + $dados;
        $id = $novo;
    } else {
        if ($achou === null) erro('Evento não encontrado.', 404);
        if ($metodo === 'PUT') $ev[$achou] = ['id' => $id] + $dados;
        else array_splice($ev, $achou, 1);
    }
    gravar_json('eventos.php', $ev);
    return ['eventos' => array_values($ev), 'id' => $id];
}));
