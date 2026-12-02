<?php

use App\Http\Middleware\AuthenticateApiToken;
use App\Http\Middleware\EnsureAdmin;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->trustProxies(headers: Request::HEADER_X_FORWARDED_FOR | Request::HEADER_X_FORWARDED_PROTO);

        $middleware->alias([
            'auth.token' => AuthenticateApiToken::class,
            'admin' => EnsureAdmin::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api', 'api/*') || $request->expectsJson(),
        );
        $exceptions->respond(function (Response $response, Throwable $exception, Request $request): Response {
            if (! $request->is('api', 'api/*')) {
                return $response;
            }

            $status = $response->getStatusCode();
            if ($status >= 500) {
                $response->headers->remove('Content-Length');

                return new JsonResponse(['message' => 'Erro interno do servidor.'], $status, $response->headers->all());
            }

            if ($response instanceof JsonResponse && $status >= 400) {
                $data = $response->getData(true);
                if (! is_array($data)) {
                    $data = [];
                }
                if (! is_string($data['message'] ?? null) || trim($data['message']) === '') {
                    $data['message'] = Response::$statusTexts[$status] ?? 'Erro inesperado.';
                    $response->setData($data);
                }
            }

            return $response;
        });
    })->create();
