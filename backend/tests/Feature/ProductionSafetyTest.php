<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Symfony\Component\HttpKernel\Exception\ServiceUnavailableHttpException;
use Tests\TestCase;

class ProductionSafetyTest extends TestCase
{
    use RefreshDatabase;

    public function test_api_client_errors_are_json_without_an_accept_header(): void
    {
        $this->get('/api/auth/me')
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Não autenticado.');

        $this->get('/api/missing-route')
            ->assertNotFound()
            ->assertJsonStructure(['message']);

        $user = User::factory()->create(['role' => User::ROLE_USER]);
        $this->withToken($user->createApiToken())->get('/api/admin/metrics')
            ->assertForbidden()
            ->assertJsonPath('message', 'Acesso restrito a administradores.');
    }

    public function test_invalid_search_parameters_return_a_message_and_field_errors(): void
    {
        $this->get('/api/spaces?page=0&per_page=101&q[]=foo&min_price=-1&sort=invalid')
            ->assertUnprocessable()
            ->assertJsonStructure(['message'])
            ->assertJsonValidationErrors(['page', 'per_page', 'q', 'min_price', 'sort']);
    }

    public function test_api_server_errors_hide_exception_details_and_preserve_retry_after(): void
    {
        $this->app['env'] = 'production';
        config(['app.debug' => false]);
        Route::get('/api/test-unavailable', static function (): never {
            throw new ServiceUnavailableHttpException(60, 'Internal diagnostic details');
        });

        $this->get('/api/test-unavailable')
            ->assertServiceUnavailable()
            ->assertHeader('Retry-After', '60')
            ->assertExactJson(['message' => 'Erro interno do servidor.']);

        config(['app.debug' => true]);
        Route::get('/api/test-server-error', static function (): never {
            throw new \RuntimeException('Internal diagnostic details');
        });

        $this->get('/api/test-server-error')
            ->assertInternalServerError()
            ->assertExactJson(['message' => 'Erro interno do servidor.']);
    }

    public function test_dev_seeder_refuses_to_run_in_production(): void
    {
        $this->app['env'] = 'production';

        $this->expectException(\RuntimeException::class);
        $this->app->make(DatabaseSeeder::class)->run();
    }

    public function test_cors_preflight_allows_only_configured_secure_origins_in_production(): void
    {
        $allowed = 'https://coworking.example.com';
        $origins = [$allowed, 'http://localhost:5173', 'https://*.example.com', 'https://other.example.com/catalogo'];
        $previous = $_SERVER;
        try {
            $_SERVER['APP_ENV'] = 'production';
            $_SERVER['CORS_ALLOWED_ORIGINS'] = implode(', ', $origins);
            $cors = require config_path('cors.php');
        } finally {
            $_SERVER = $previous;
        }
        $this->assertTrue($cors['invalid_config']);
        config(['cors' => $cors]);

        foreach ($origins as $origin) {
            $preflight = $this->options('/api/auth/me', [], [
                'Origin' => $origin,
                'Access-Control-Request-Method' => 'GET',
                'Access-Control-Request-Headers' => 'Authorization',
            ])->assertNoContent();

            if ($origin === $allowed) {
                $preflight->assertHeader('Access-Control-Allow-Origin', $allowed);
            } else {
                $preflight->assertHeaderMissing('Access-Control-Allow-Origin');
            }
            $preflight->assertHeaderMissing('Access-Control-Allow-Credentials');
        }
    }

    public function test_production_config_check_rejects_unsafe_values_before_migration(): void
    {
        $this->app['env'] = 'production';
        config([
            'app.debug' => true,
            'app.key' => '',
            'app.url' => 'http://coworking.example.com',
            'trustedproxy.proxies' => ['0.0.0.0/0'],
        ]);

        $this->artisan('coworking:validate-production')
            ->expectsOutputToContain('APP_DEBUG')
            ->expectsOutputToContain('APP_KEY')
            ->expectsOutputToContain('APP_URL')
            ->expectsOutputToContain('TRUSTED_PROXIES')
            ->assertFailed();
    }

    public function test_create_admin_generates_password_and_promotes(): void
    {
        $this->artisan('coworking:create-admin', ['email' => 'Dono@Empresa.com', '--name' => 'Dono'])
            ->expectsOutputToContain('Administrador pronto: dono@empresa.com')
            ->assertSuccessful();

        $this->assertTrue(User::where('email', 'dono@empresa.com')->firstOrFail()->isAdmin());
    }

    public function test_create_admin_promotes_existing_user_and_rejects_weak_password(): void
    {
        $user = User::factory()->create(['email' => 'ana@empresa.com']);

        $this->artisan('coworking:create-admin', ['email' => 'ana@empresa.com', '--password' => 'curta'])->assertFailed();
        $this->assertFalse($user->fresh()->isAdmin());

        $this->artisan('coworking:create-admin', ['email' => 'ana@empresa.com'])->assertSuccessful();
        $this->assertTrue($user->fresh()->isAdmin());
    }
}
