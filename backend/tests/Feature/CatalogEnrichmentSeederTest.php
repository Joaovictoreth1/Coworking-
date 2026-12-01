<?php

namespace Tests\Feature;

use App\Models\Space;
use App\Models\User;
use Database\Seeders\CatalogEnrichmentSeeder;
use Database\Seeders\CoworkingCompaniesSeeder;
use Database\Seeders\OsmCoworkingsSpSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CatalogEnrichmentSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_catalog_updates_in_place_and_exposes_unique_credited_images(): void
    {
        User::factory()->create(['role' => User::ROLE_ADMIN]);
        $this->seed([CoworkingCompaniesSeeder::class, OsmCoworkingsSpSeeder::class]);
        $original = Space::query()->where('name', 'Teia Centro')->firstOrFail();

        $this->seed(CatalogEnrichmentSeeder::class);
        $this->seed(CatalogEnrichmentSeeder::class);

        $active = Space::query()->where('is_active', true)->get();
        $this->assertGreaterThan(43, $active->count());
        $this->assertSame($active->count(), $active->pluck('catalog_details.photo.file')->unique()->count());
        $this->assertFalse(Space::query()->where('name', 'Campus Girassol')->firstOrFail()->is_active);
        $this->assertSame('sp:9', $original->refresh()->catalog_ref);
        $this->getJson("/api/spaces/{$original->id}")
            ->assertOk()
            ->assertJsonPath('data.booking_enabled', false)
            ->assertJsonPath('data.catalog_details.photo.illustrative', true)
            ->assertJsonPath('data.catalog_details.sources.0.url', 'https://adesampa.com.br/teia/work/centro/');
    }

    public function test_import_does_not_overwrite_a_bookable_space_at_the_same_address(): void
    {
        User::factory()->create(['role' => User::ROLE_ADMIN]);
        $existing = Space::factory()->create([
            'street' => 'Av. Paulista',
            'number' => '475',
            'city' => 'São Paulo',
            'state' => 'SP',
            'is_active' => true,
            'booking_enabled' => true,
        ]);

        $this->seed(CatalogEnrichmentSeeder::class);

        $this->assertDatabaseMissing('spaces', ['catalog_ref' => 'sp:2104']);
        $this->assertTrue($existing->refresh()->booking_enabled);
    }
}
