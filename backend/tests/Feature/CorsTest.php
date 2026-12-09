<?php

declare(strict_types=1);

namespace Tests\Feature;

use Illuminate\Testing\TestResponse;
use PHPUnit\Framework\Attributes\BackupGlobals;
use Tests\TestCase;

#[BackupGlobals(true)]
class CorsTest extends TestCase
{
    public function test_preflight_matches_browser_serialization_of_configured_origins(): void
    {
        $this->loadProductionCors('https://App.Example.com:443,https://other.example.com:8443');

        $this->assertFalse(config('cors.invalid_config'));
        foreach (['https://app.example.com', 'https://other.example.com:8443'] as $origin) {
            $this->preflight($origin)->assertNoContent()
                ->assertHeader('Access-Control-Allow-Origin', $origin)
                ->assertHeaderMissing('Access-Control-Allow-Credentials');
        }

        $this->preflight('https://other.example.com')
            ->assertNoContent()
            ->assertHeaderMissing('Access-Control-Allow-Origin');
    }

    public function test_production_rejects_insecure_wildcard_and_non_origin_values(): void
    {
        $this->loadProductionCors('http://app.example.com,https://*.example.com,https://app.example.com/path');

        $this->assertTrue(config('cors.invalid_config'));
        $this->assertSame([], config('cors.allowed_origins'));
        $this->preflight('https://app.example.com')
            ->assertNoContent()
            ->assertHeaderMissing('Access-Control-Allow-Origin');
    }

    private function loadProductionCors(string $origins): void
    {
        $_ENV['APP_ENV'] = $_SERVER['APP_ENV'] = 'production';
        $_ENV['CORS_ALLOWED_ORIGINS'] = $_SERVER['CORS_ALLOWED_ORIGINS'] = $origins;

        config(['cors' => require config_path('cors.php')]);
    }

    private function preflight(string $origin): TestResponse
    {
        return $this->call('OPTIONS', '/api/admin/spaces', server: [
            'HTTP_ORIGIN' => $origin,
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
            'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'authorization,content-type',
        ]);
    }
}
