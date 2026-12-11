<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ChangePasswordTest extends TestCase
{
    use RefreshDatabase;

    private function actingToken(User $user): array
    {
        return ['Authorization' => 'Bearer '.$user->createApiToken('teste')];
    }

    public function test_requires_authentication(): void
    {
        $this->postJson('/api/auth/password', [])->assertStatus(401);
    }

    public function test_changes_password_and_keeps_current_session(): void
    {
        $user = User::factory()->create(['password' => 'senha-antiga-123']);
        $headers = $this->actingToken($user);
        $user->createApiToken('outro-dispositivo');

        $this->postJson('/api/auth/password', [
            'current_password' => 'senha-antiga-123',
            'password' => 'senha-nova-456',
            'password_confirmation' => 'senha-nova-456',
        ], $headers)->assertOk();

        $this->assertTrue(Hash::check('senha-nova-456', $user->fresh()->password));
        // Só o token usado na troca sobrevive; os demais são revogados.
        $this->assertSame(1, $user->apiTokens()->count());
        $this->getJson('/api/auth/me', $headers)->assertOk();
    }

    public function test_rejects_wrong_current_password(): void
    {
        $user = User::factory()->create(['password' => 'senha-antiga-123']);

        $this->postJson('/api/auth/password', [
            'current_password' => 'errada-errada',
            'password' => 'senha-nova-456',
            'password_confirmation' => 'senha-nova-456',
        ], $this->actingToken($user))
            ->assertStatus(422)
            ->assertJsonValidationErrors('current_password');

        $this->assertTrue(Hash::check('senha-antiga-123', $user->fresh()->password));
    }

    public function test_rejects_same_password_and_bad_confirmation(): void
    {
        $user = User::factory()->create(['password' => 'senha-antiga-123']);
        $headers = $this->actingToken($user);

        $this->postJson('/api/auth/password', [
            'current_password' => 'senha-antiga-123',
            'password' => 'senha-antiga-123',
            'password_confirmation' => 'senha-antiga-123',
        ], $headers)->assertStatus(422)->assertJsonValidationErrors('password');

        $this->postJson('/api/auth/password', [
            'current_password' => 'senha-antiga-123',
            'password' => 'senha-nova-456',
            'password_confirmation' => 'diferente-789',
        ], $headers)->assertStatus(422)->assertJsonValidationErrors('password');
    }
}
