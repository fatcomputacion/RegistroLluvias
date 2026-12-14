<?php
// Recibe las sugerencias de la página y las manda por correo.
// GET  entrega un permiso firmado y con hora; POST lo exige para enviar.
// El correo de destino está en sugerencias-config.php, que no se sube al repositorio.
const MAXIMO = 1500;          // letras por sugerencia
const POR_HORA = 4;           // envíos por visitante y por hora
const POR_DIA = 60;           // envíos por día entre todos
const ESPERA = 3;             // segundos mínimos entre abrir el formulario y enviar
const VENCE = 7200;           // el permiso dura dos horas

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function responder($codigo, $datos) {
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}
function error($codigo, $mensaje) { responder($codigo, ['ok' => false, 'mensaje' => $mensaje]); }
function campo($nombre) { return isset($_POST[$nombre]) && is_string($_POST[$nombre]) ? $_POST[$nombre] : ''; }

$config = is_file(__DIR__ . '/sugerencias-config.php') ? require __DIR__ . '/sugerencias-config.php' : null;
if (!is_array($config) || empty($config['para']) || empty($config['desde']) || strlen(isset($config['clave']) ? $config['clave'] : '') < 32) {
    error_log('Sugerencias: falta completar sugerencias-config.php');
    error(500, 'Las sugerencias no están disponibles en este momento.');
}
$ahora = time();
$firmar = function ($texto) use ($config) { return hash_hmac('sha256', $texto, $config['clave']); };

if ($_SERVER['REQUEST_METHOD'] === 'GET') responder(200, ['hora' => $ahora, 'firma' => $firmar("permiso|$ahora")]);
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { header('Allow: GET, POST'); error(405, 'Método no permitido.'); }

// Campo escondido: una persona no lo ve, un robot lo completa. Se le contesta que salió bien y no se manda nada.
if (campo('web') !== '') responder(200, ['ok' => true]);

$origen = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
if ($origen !== '' && preg_replace('#^https?://#i', '', $origen) !== $_SERVER['HTTP_HOST']) error(403, 'El envío tiene que hacerse desde la página.');

$hora = campo('hora');
if (!ctype_digit($hora) || !hash_equals($firmar("permiso|$hora"), campo('firma')) || $ahora - (int) $hora > VENCE)
    error(403, 'El formulario venció. Probá de nuevo.');
if ($ahora - (int) $hora < ESPERA) error(429, 'Esperá unos segundos y volvé a enviar.');

$texto = str_replace(["\r\n", "\r"], "\n", campo('texto'));
if (!preg_match('//u', $texto)) error(400, 'No se pudo leer el texto.');
$texto = trim(preg_replace('/[^\P{C}\n\t]/u', '', $texto));
$largo = preg_match_all('/./us', $texto);
if ($largo < 5) error(400, 'Escribí tu sugerencia antes de enviar.');
if ($largo > MAXIMO) error(400, 'La sugerencia es muy larga: el máximo son ' . MAXIMO . ' letras.');
if (preg_match_all('#https?://|www\.#i', $texto) > 2) error(400, 'La sugerencia tiene demasiados enlaces.');

// Tope de envíos. Se guarda la hora y una huella irreversible de la conexión; a las 24 horas se borra.
$quien = substr($firmar('visita|' . $_SERVER['REMOTE_ADDR']), 0, 24);
$archivo = null;
foreach ([sys_get_temp_dir(), __DIR__] as $carpeta) {
    $archivo = @fopen($carpeta . '/sugerencias-' . substr($firmar('archivo'), 0, 16) . '.json', 'c+');
    if ($archivo) break;
}
if (!$archivo || !flock($archivo, LOCK_EX)) {
    error_log('Sugerencias: no se pudo guardar el control de envíos');
    error(500, 'No se pudo enviar en este momento. Probá más tarde.');
}
$envios = json_decode(stream_get_contents($archivo), true);
$envios = array_values(array_filter(is_array($envios) ? $envios : [], function ($e) use ($ahora) { return $e[0] > $ahora - 86400; }));
$propios = array_filter($envios, function ($e) use ($ahora, $quien) { return $e[1] === $quien && $e[0] > $ahora - 3600; });
if (count($propios) >= POR_HORA || count($envios) >= POR_DIA) error(429, 'Ya se enviaron varias sugerencias. Probá de nuevo más tarde.');

$asunto = '=?UTF-8?B?' . base64_encode('Sugerencia para la página de lluvias') . '?=';
$cuerpo = "Llegó una sugerencia desde la página de Establecimiento El Chavo:\n\n$texto\n";
$cabeceras = implode("\r\n", [
    'From: "El Chavo - Sugerencias" <' . $config['desde'] . '>',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
]);
if (!@mail($config['para'], $asunto, chunk_split(base64_encode($cuerpo)), $cabeceras)) {
    error_log('Sugerencias: el servidor no aceptó el correo');
    error(500, 'No se pudo enviar en este momento. Probá más tarde.');
}
$envios[] = [$ahora, $quien];
rewind($archivo); ftruncate($archivo, 0); fwrite($archivo, json_encode($envios)); fflush($archivo);
responder(200, ['ok' => true]);
