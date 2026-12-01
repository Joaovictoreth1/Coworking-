<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Space;
use App\Models\User;
use Database\Seeders\CoworkingCompaniesSeeder;
use Database\Seeders\OsmCoworkingsSpSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use RuntimeException;
use Tests\TestCase;

class OsmCoworkingsSpSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_production_import_keeps_catalog_metadata_and_public_pagination(): void
    {
        $this->app['env'] = 'production';
        User::factory()->create(['role' => User::ROLE_ADMIN]);
        $this->artisan('db:seed', ['--class' => CoworkingCompaniesSeeder::class, '--force' => true])->assertSuccessful();
        $this->artisan('db:seed', ['--class' => OsmCoworkingsSpSeeder::class, '--force' => true])->assertSuccessful();

        $spaces = Space::query()->whereNotNull('osm_ref');
        $count = $spaces->count();
        $this->assertGreaterThan(15, $count);
        $this->assertDatabaseMissing('spaces', ['osm_ref' => 'osm:node/5929940474']);
        $this->assertDatabaseHas('spaces', ['name' => 'CIVI-CO / Impact Hub São Paulo', 'osm_ref' => null]);
        $this->assertSame($count, (clone $spaces)->where('booking_enabled', false)->count());
        $this->assertSame($count, (clone $spaces)->where('state', 'SP')->whereNotNull('latitude')->whereNotNull('longitude')->count());
        [$sample, $missingAddress] = [
            (clone $spaces)->whereNotNull('opening_hours')->firstOrFail(),
            (clone $spaces)->whereNull('street')->where('source_url', 'like', 'https://www.openstreetmap.org/%')->firstOrFail(),
        ];
        $this->assertCount(7, $sample->opening_hours);
        $this->assertSame('https://www.openstreetmap.org/'.substr($missingAddress->osm_ref, 4), $missingAddress->source_url);
        $this->assertStringContainsString('Dados © colaboradores do OpenStreetMap (ODbL)', $sample->description);

        $this->artisan('db:seed', ['--class' => OsmCoworkingsSpSeeder::class, '--force' => true])->assertSuccessful();
        $this->assertDatabaseCount('users', 1);
        $this->assertDatabaseCount('spaces', $count + 11);
        $this->assertSame($sample->id, $spaces->where('osm_ref', $sample->osm_ref)->sole()->id);

        $pageOne = $this->getJson('/api/spaces')
            ->assertOk()->assertJsonCount(15, 'data')->assertJsonPath('meta.total', $count + 11);
        $pageTwo = $this->getJson('/api/spaces?page=2')
            ->assertOk()->assertJsonCount(15, 'data')->assertJsonPath('meta.current_page', 2);
        $this->assertSame([], array_intersect(array_column($pageOne->json('data'), 'id'), array_column($pageTwo->json('data'), 'id')));
        $this->getJson('/api/spaces?q='.urlencode($sample->city))
            ->assertOk()
            ->assertJsonFragment(['city' => $sample->city]);
        $this->getJson("/api/spaces/{$sample->id}")
            ->assertOk()
            ->assertJsonPath('data.osm_ref', $sample->osm_ref)
            ->assertJsonPath('data.booking_enabled', false);
    }

    public function test_skips_curated_matches_by_name_and_city_or_nearby_coordinates(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $entries = json_decode(file_get_contents(database_path('data/osm_coworkings_sp.json')), true, flags: JSON_THROW_ON_ERROR)['spaces'];
        $marker = CoworkingCompaniesSeeder::SOURCE_NOTICE.'https://example.org';
        $matching = Space::factory()->for($admin, 'user')->create([
            'name' => mb_strtoupper($entries[0]['name']),
            'city' => $entries[0]['municipality'] ?? $entries[0]['city'],
            'state' => 'SP',
            'description' => 'Curadoria original.'.$marker,
        ]);
        $nearby = Space::factory()->for($admin, 'user')->create([
            'name' => 'Outro nome no catálogo',
            'state' => 'SP',
            'description' => 'Curadoria original.'.$marker,
            'latitude' => $entries[1]['lat'],
            'longitude' => $entries[1]['lon'],
        ]);

        $this->seed(OsmCoworkingsSpSeeder::class);

        foreach (array_slice($entries, 0, 2) as $entry) {
            $this->assertDatabaseMissing('spaces', ['osm_ref' => "osm:{$entry['osm_type']}/{$entry['osm_id']}"]);
        }
        $this->assertNull($matching->fresh()->osm_ref);
        $this->assertNull($nearby->fresh()->osm_ref);
    }

    public function test_import_requires_an_existing_administrator(): void
    {
        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('Crie um administrador');
        $this->seed(OsmCoworkingsSpSeeder::class);
    }
}
