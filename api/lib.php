<?php
// Funções comuns da API. Compatível com PHP 7.4 ou mais novo.
declare(strict_types=1);

const DADOS = __DIR__ . '/../dados';
const CABECALHO = "<?php http_response_code(404); exit; ?>\n"; // se alguém abrir o arquivo de dados pelo navegador, só recebe 404
const MAX_FALHAS = 5;     // tentativas de senha erradas...
const JANELA = 900;       // ...dentro de 15 minutos (em segundos)

function config(): array {
    static $c = null;
    if ($c === null) $c = require __DIR__ . '/config.php';
    return $c;
}

function json_out(array $dados, int $codigo = 200): void {
    http_response_code($codigo);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($dados, JSON_UNESCAPED_UNICODE);
    exit;
}

function erro(string $mensagem, int $codigo): void {
    json_out(['erro' => $mensagem], $codigo);
}

function corpo(): array {
    $r = json_decode(file_get_contents('php://input') ?: '', true);
    return is_array($r) ? $r : [];
}

function tam(string $s): int {
    return function_exists('mb_strlen') ? mb_strlen($s) : strlen($s);
}

/* ---------- sessão e proteção contra pedidos forjados (CSRF) ---------- */

function iniciar_sessao(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_name('giambelli');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
    ini_set('session.use_strict_mode', '1');
    session_start();
}

function exigir_admin(): void {
    iniciar_sessao();
    if (empty($_SESSION['admin'])) erro('É preciso entrar no painel.', 401);
    $enviado = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!hash_equals((string)($_SESSION['csrf'] ?? ''), (string)$enviado)) {
        erro('Pedido recusado. Recarregue a página e entre de novo.', 403);
    }
}

/* ---------- arquivos de dados (JSON dentro de um .php que responde 404) ---------- */

function ler_json(string $arquivo): array {
    $f = DADOS . '/' . $arquivo;
    if (!is_file($f)) return [];
    $txt = (string)file_get_contents($f);
    if (strpos($txt, CABECALHO) === 0) $txt = substr($txt, strlen(CABECALHO));
    $j = json_decode($txt, true);
    return is_array($j) ? $j : [];
}

function gravar_json(string $arquivo, array $dados): void {
    $tmp = DADOS . '/' . $arquivo . '.tmp';
    $ok = file_put_contents($tmp, CABECALHO . json_encode($dados, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX);
    if ($ok === false || !rename($tmp, DADOS . '/' . $arquivo)) {
        erro('Não foi possível gravar os dados. Confira a permissão de escrita da pasta "dados".', 500);
    }
}

// Executa $fn com o acesso aos arquivos de dados travado, para dois pedidos não se atropelarem.
function com_trava(callable $fn) {
    $h = fopen(DADOS . '/.trava', 'c');
    if ($h === false) erro('Não foi possível usar a pasta "dados". Confira a permissão de escrita.', 500);
    flock($h, LOCK_EX);
    try {
        return $fn();
    } finally {
        flock($h, LOCK_UN);
        fclose($h);
    }
}

function ler_eventos(): array {
    return array_values(ler_json('eventos.php'));
}

/* ---------- limite de tentativas de login ---------- */

function chave_cliente(): string {
    return hash('sha256', (string)($_SERVER['REMOTE_ADDR'] ?? ''));
}

function limitar_tentativas(): void {
    com_trava(function () {
        $r = ler_json('tentativas.php')[chave_cliente()] ?? null;
        if ($r && time() - $r['t'] < JANELA && $r['n'] >= MAX_FALHAS) {
            $min = (int)ceil((JANELA - (time() - $r['t'])) / 60);
            erro('Muitas tentativas erradas. Tente de novo em ' . $min . ' minuto(s).', 429);
        }
    });
}

function registrar_falha(): void {
    com_trava(function () {
        $t = ler_json('tentativas.php');
        foreach ($t as $k => $r) if (time() - $r['t'] >= JANELA) unset($t[$k]);   // limpa registros antigos
        $k = chave_cliente();
        $t[$k] = isset($t[$k]) ? ['n' => $t[$k]['n'] + 1, 't' => $t[$k]['t']] : ['n' => 1, 't' => time()];
        gravar_json('tentativas.php', $t);
    });
}

function limpar_falhas(): void {
    com_trava(function () {
        $t = ler_json('tentativas.php');
        unset($t[chave_cliente()]);
        gravar_json('tentativas.php', $t);
    });
}
