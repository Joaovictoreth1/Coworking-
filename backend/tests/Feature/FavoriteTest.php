<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Space;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class FavoriteTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_favorite_and_unfavorite_space(): void
    {
        $user = User::factory()->create();
        $token = $user->createApiToken('test');
        $space = Space::factory()->create(['is_active' => true]);

        // Favoritar
        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/spaces/{$space->id}/favorite");

        $response->assertStatus(200)
            ->assertJson(['favorited' => true]);

        $this->assertDatabaseHas('favorites', [
            'user_id' => $user->id,
            'space_id' => $space->id,
        ]);

        // Listar favoritos
        $listResponse = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/favorites');

        $listResponse->assertStatus(200);
        $this->assertCount(1, $listResponse->json('data'));

        // Desfavoritar
        $deleteResponse = $this->withHeader('Authorization', "Bearer {$token}")
            ->deleteJson("/api/spaces/{$space->id}/favorite");

        $deleteResponse->assertStatus(200)
            ->assertJson(['favorited' => false]);

        $this->assertDatabaseMissing('favorites', [
            'user_id' => $user->id,
            'space_id' => $space->id,
        ]);
    }

    public function test_concurrent_favorite_add_keeps_the_existing_row_and_timestamp(): void
    {
        $user = User::factory()->create();
        $space = Space::factory()->create(['is_active' => true]);
        $token = $user->createApiToken('test');
        $timestamp = now()->subMinute()->toDateTimeString();
        $row = [
            'user_id' => $user->id,
            'space_id' => $space->id,
            'created_at' => $timestamp,
            'updated_at' => $timestamp,
        ];
        $inserted = false;

        DB::connection()->beforeExecuting(function (string $sql) use (&$inserted, $row): void {
            if (! $inserted && preg_match('/^insert into .?favorites.? /i', $sql)) {
                $inserted = true;
                DB::table('favorites')->insert($row);
            }
        });

        $this->withToken($token)->postJson("/api/spaces/{$space->id}/favorite")
            ->assertOk()
            ->assertJson(['favorited' => true]);

        $this->assertTrue($inserted);
        $this->assertDatabaseCount('favorites', 1);
        $this->assertDatabaseHas('favorites', $row);
    }

    public function test_unauthenticated_user_cannot_favorite(): void
    {
        $space = Space::factory()->create(['is_active' => true]);

        $response = $this->postJson("/api/spaces/{$space->id}/favorite");

        $response->assertStatus(401);
    }

    public function test_favorite_pages_keep_newest_insertions_first_when_timestamps_tie(): void
    {
        $user = User::factory()->create();
        $token = $user->createApiToken('test');
        $spaces = Space::factory()->count(16)->create(['is_active' => true]);
        $timestamp = now()->startOfSecond();

        foreach ($spaces->reverse() as $space) {
            $user->favoriteSpaces()->attach($space->id, [
                'created_at' => $timestamp,
                'updated_at' => $timestamp,
            ]);
        }

        $firstPage = $this->withToken($token)->getJson('/api/favorites');
        $secondPage = $this->withToken($token)->getJson('/api/favorites?page=2');

        $firstPage->assertOk()->assertJsonPath('meta.total', 16);
        $secondPage->assertOk()->assertJsonPath('meta.current_page', 2);
        $this->assertSame($spaces->pluck('id')->all(), [
            ...array_column($firstPage->json('data'), 'id'),
            ...array_column($secondPage->json('data'), 'id'),
        ]);
    }
}
