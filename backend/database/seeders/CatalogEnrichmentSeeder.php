<?php

namespace Database\Seeders;

use App\Models\Space;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class CatalogEnrichmentSeeder extends Seeder
{
    public function run(): void
    {
        $owner = User::where('role', User::ROLE_ADMIN)->orderBy('id')->firstOrFail();
        $json = file_get_contents(database_path('data/catalog_sp.json'));
        if ($json === false) {
            throw new RuntimeException('Não foi possível ler o catálogo de São Paulo.');
        }
        $snapshot = json_decode($json, true, flags: JSON_THROW_ON_ERROR);

        $counts = DB::transaction(function () use ($owner, $snapshot) {
            $inventory = Space::where('state', 'SP')->lockForUpdate()->get();
            $loaded = $skipped = $retired = 0;

            foreach ($snapshot['retired'] as $entry) {
                foreach ($inventory->where('osm_ref', $entry['osm_ref']) as $space) {
                    $space->update(['is_active' => false, 'booking_enabled' => false]);
                    $retired++;
                }
            }

            foreach ($snapshot['spaces'] as $entry) {
                $entry['state'] = 'SP';
                $entry['catalog_ref'] = 'sp:'.$entry['id'];
                $space = $inventory->firstWhere('catalog_ref', $entry['catalog_ref']);
                if ($space === null && isset($entry['osm_ref'])) {
                    $space = $inventory->firstWhere('osm_ref', $entry['osm_ref']);
                }
                if ($space === null && $entry['id'] <= 11) {
                    $space = $inventory->first(fn (Space $item) => $item->name === $entry['name']
                        && str_contains($item->description ?? '', CoworkingCompaniesSeeder::SOURCE_NOTICE));
                }
                if (($space !== null && $space->booking_enabled)
                    || ($space === null && $inventory->contains(fn (Space $item) => self::duplicate($item, $entry)))) {
                    $skipped++;

                    continue;
                }

                $attributes = Arr::only($entry, [
                    'catalog_ref', 'catalog_details', 'osm_ref', 'name', 'description', 'capacity', 'street', 'number',
                    'complement', 'neighborhood', 'city', 'state', 'zip_code', 'source_url', 'opening_hours', 'amenities',
                    'latitude', 'longitude', 'hourly_price', 'daily_price', 'monthly_price', 'is_free',
                ]) + [
                    'booking_enabled' => false,
                    'is_active' => true,
                    'availability' => null,
                ];

                if ($space === null) {
                    $inventory->push($owner->spaces()->create($attributes));
                } else {
                    $space->update($attributes);
                }
                $loaded++;
            }

            return [$loaded, $skipped, $retired];
        });

        $this->command?->info("Catálogo SP: {$counts[0]} importados/atualizados, {$counts[1]} preservados por duplicidade ou reserva, {$counts[2]} encerrados.");
    }

    /** @param array<string, mixed> $entry */
    private static function duplicate(Space $space, array $entry): bool
    {
        if (! $space->is_active || self::key($space->city) !== self::key($entry['city'])) {
            return false;
        }

        if (self::key($space->name) === self::key($entry['name'])) {
            return true;
        }

        $number = self::key($entry['number'] ?? '');

        return $number !== '' && $number !== 'sn'
            && self::key($space->number ?? '') === $number
            && self::key($entry['street'] ?? '') !== ''
            && self::key($space->street ?? '') === self::key($entry['street']);
    }

    private static function key(string $value): string
    {
        return (string) Str::of($value)->ascii()->lower()
            ->replaceMatches('/^av[. ]+/', 'avenida ')->replaceMatches('/^r[. ]+/', 'rua ')
            ->replaceMatches('/[^a-z0-9]+/', '');
    }
}
