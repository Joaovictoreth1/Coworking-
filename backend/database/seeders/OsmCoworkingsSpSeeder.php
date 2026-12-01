<?php

namespace Database\Seeders;

use App\Models\Space;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class OsmCoworkingsSpSeeder extends Seeder
{
    private const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

    public function run(): void
    {
        $owner = User::where('role', User::ROLE_ADMIN)->orderBy('id')->first();
        if ($owner === null) {
            throw new RuntimeException('Crie um administrador com php artisan coworking:create-admin antes de importar o catálogo.');
        }

        $json = file_get_contents(database_path('data/osm_coworkings_sp.json'));
        if ($json === false) {
            throw new RuntimeException('Não foi possível ler o catálogo do OpenStreetMap.');
        }

        $snapshot = json_decode($json, true, flags: JSON_THROW_ON_ERROR);
        $curated = Space::query()->where('state', 'SP')->whereNull('osm_ref')
            ->where('description', 'like', '%'.CoworkingCompaniesSeeder::SOURCE_NOTICE.'%')->get();
        $imported = 0;
        $skipped = 0;

        DB::transaction(function () use ($owner, $snapshot, $curated, &$imported, &$skipped) {
            foreach ($snapshot['spaces'] as $entry) {
                $city = $entry['municipality'] ?? $entry['city'];
                $reference = "osm:{$entry['osm_type']}/{$entry['osm_id']}";
                $existing = Space::query()->where('osm_ref', $reference)->first();

                if ($curated->contains(fn (Space $space) => self::isDuplicate($space, $entry, $city))) {
                    if ($existing !== null) {
                        $existing->update(['is_active' => false, 'booking_enabled' => false]);
                    }
                    $skipped++;

                    continue;
                }

                $zip = $entry['zip_code'];
                $attrs = [
                    'name' => $entry['name'],
                    'description' => 'Cadastro informativo. Dados © colaboradores do OpenStreetMap (ODbL).',
                    'street' => $entry['street'],
                    'number' => $entry['number'],
                    'neighborhood' => $entry['neighborhood'],
                    'city' => $city,
                    'state' => 'SP',
                    'zip_code' => $zip !== null && preg_match('/^\d{5}-?\d{3}$/D', $zip) ? $zip : null,
                    'latitude' => $entry['lat'],
                    'longitude' => $entry['lon'],
                    'source_url' => self::webUrl($entry['website']) ?? "https://www.openstreetmap.org/{$entry['osm_type']}/{$entry['osm_id']}",
                    'opening_hours' => self::schedule($entry['opening_hours']),
                    'availability' => null,
                    'booking_enabled' => false,
                    'is_active' => true,
                ];

                if ($existing !== null) {
                    $existing->update($attrs);
                } else {
                    $owner->spaces()->create(['osm_ref' => $reference] + $attrs);
                }
                $imported++;
            }
        });

        $this->command?->info("OpenStreetMap: {$imported} locais importados/atualizados, {$skipped} duplicatas do catálogo original.");
    }

    /** @param array{name: string, street: ?string, number: ?string, lat: float, lon: float} $entry */
    private static function isDuplicate(Space $curated, array $entry, string $city): bool
    {
        if (self::key($curated->city) === self::key($city)) {
            if (self::key($curated->name) === self::key($entry['name'])) {
                return true;
            }

            if ($curated->street !== null && $entry['street'] !== null
                && $curated->number !== null && $entry['number'] !== null
                && self::key($curated->street) === self::key($entry['street'])
                && self::key($curated->number) === self::key($entry['number'])) {
                return true;
            }
        }

        if ($curated->latitude === null || $curated->longitude === null) {
            return false;
        }

        $lat = deg2rad($entry['lat'] - $curated->latitude);
        $lon = deg2rad($entry['lon'] - $curated->longitude);
        $a = sin($lat / 2) ** 2
            + cos(deg2rad($entry['lat'])) * cos(deg2rad($curated->latitude)) * sin($lon / 2) ** 2;

        return 12742000 * asin(min(1, sqrt($a))) <= 100;
    }

    private static function key(string $value): string
    {
        return (string) Str::of($value)->ascii()->lower()->replaceMatches('/[^a-z0-9]+/', '')->trim();
    }

    private static function webUrl(?string $url): ?string
    {
        if ($url === null || filter_var($url, FILTER_VALIDATE_URL) === false) {
            return null;
        }

        $scheme = parse_url($url, PHP_URL_SCHEME);

        return is_string($scheme) && in_array(strtolower($scheme), ['http', 'https'], true) ? $url : null;
    }

    /** @return list<array{day: int, enabled: bool, from?: string, to?: string}>|null */
    private static function schedule(?string $hours): ?array
    {
        if ($hours === null) {
            return null;
        }

        $days = array_map(fn (int $day) => ['day' => $day, 'enabled' => false], range(0, 6));
        $time = '(?:[01]\d|2[0-3]):[0-5]\d';
        foreach (explode(';', $hours) as $rule) {
            if (! preg_match("/^([A-Za-z,-]+)\s+({$time})-({$time})$/D", trim($rule), $parts)
                || $parts[3] <= $parts[2]) {
                return null;
            }

            foreach (explode(',', $parts[1]) as $group) {
                $range = explode('-', $group);
                $first = array_search($range[0], self::DAYS, true);
                $last = array_search(end($range), self::DAYS, true);
                if ($first === false || $last === false || count($range) > 2) {
                    return null;
                }

                for ($day = $first; ; $day = ($day + 1) % 7) {
                    if ($days[$day]['enabled']) {
                        return null;
                    }
                    $days[$day] = ['day' => $day, 'enabled' => true, 'from' => $parts[2], 'to' => $parts[3]];
                    if ($day === $last) {
                        break;
                    }
                }
            }
        }

        return $days;
    }
}
