<?php

$configured = array_values(array_filter(array_map(trim(...), explode(',', (string) env('CORS_ALLOWED_ORIGINS', '')))));
$production = env('APP_ENV', 'production') === 'production';
$origins = [];
$invalidConfig = false;

foreach ($configured as $origin) {
    $parts = parse_url($origin);
    $scheme = strtolower($parts['scheme'] ?? '');

    if (filter_var($origin, FILTER_VALIDATE_URL) === false
        || ! in_array($scheme, $production ? ['https'] : ['http', 'https'], true)
        || ! isset($parts['host'])
        || str_contains($origin, '*')
        || array_diff(array_keys($parts), ['scheme', 'host', 'port']) !== []) {
        $invalidConfig = true;

        continue;
    }

    $defaultPort = $scheme === 'https' ? 443 : 80;
    $port = $parts['port'] ?? $defaultPort;
    $origins[] = $scheme.'://'.strtolower($parts['host']).($port === $defaultPort ? '' : ':'.$port);
}

return [
    'paths' => ['api/*'],
    'allowed_methods' => ['*'],
    'allowed_origins' => array_values(array_unique($origins)),
    'invalid_config' => $invalidConfig,
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => false,
];
