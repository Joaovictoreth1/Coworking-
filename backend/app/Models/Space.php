<?php

namespace App\Models;

use Database\Factories\SpaceFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\Pivot;
use Illuminate\Database\SQLiteConnection;

/**
 * @phpstan-type ScheduleDay array{day?: int|string, enabled?: bool|int|string, from?: string|null, to?: string|null}
 *
 * @property list<ScheduleDay>|null $opening_hours
 * @property list<ScheduleDay>|null $availability
 * @property list<string>|null $amenities
 */
class Space extends Model
{
    /** @use HasFactory<SpaceFactory> */
    use HasFactory;

    public const MAX_PHOTOS = 10;

    public const CATALOG_BOOKING_MESSAGE = 'Este local é somente catálogo e não aceita reservas pela plataforma.';

    // Constantes para evitar "Magic Strings" espalhadas pelo código
    public const PRICE_HOURLY = 'hourly';

    public const PRICE_DAILY = 'daily';

    public const PRICE_MONTHLY = 'monthly';

    public const PRICE_FREE = 'free';

    protected $fillable = [
        'user_id', 'name', 'description', 'capacity', 'zip_code', 'street',
        'number', 'complement', 'neighborhood', 'city', 'state',
        'hourly_price', 'daily_price', 'monthly_price', 'is_free',
        'opening_hours', 'availability', 'amenities', 'is_active',
        'booking_enabled', 'source_url',
        'osm_ref', 'latitude', 'longitude',
        'catalog_ref', 'catalog_details',
    ];

    protected $attributes = ['booking_enabled' => true];

    protected function casts(): array
    {
        return [
            'capacity' => 'integer',
            'opening_hours' => 'array',
            'availability' => 'array',
            'amenities' => 'array',
            'is_active' => 'boolean',
            'is_free' => 'boolean',
            'booking_enabled' => 'boolean',
            'latitude' => 'float',
            'longitude' => 'float',
            'catalog_details' => 'array',
        ];
    }

    /** Busca por nome, rua, bairro ou cidade. */
    /**
     * @param  Builder<Space>  $query
     * @return Builder<Space>
     */
    public function scopeSearch(Builder $query, ?string $term): Builder
    {
        $term = trim((string) $term);

        if ($term === '') {
            return $query;
        }

        $like = '%'.strtr($term, ['!' => '!!', '%' => '!%', '_' => '!_']).'%';

        return $query->where(function (Builder $query) use ($like): void {
            foreach (['name', 'street', 'neighborhood', 'city'] as $column) {
                $query->orWhereRaw("{$column} like ? escape '!'", [$like]);
            }
        });
    }

    /** Nota média, total de avaliações e (se houver usuário) se ele favoritou o local. */
    /**
     * @param  Builder<Space>  $query
     * @return Builder<Space>
     */
    public function scopeWithStats(Builder $query, ?User $user = null): Builder
    {
        $query->withAvg('reviews', 'rating')->withCount('reviews');

        if ($user) {
            $query->withExists([
                'favoritedBy as is_favorite' => fn (Builder $q) => $q->where('users.id', $user->id),
            ]);
        }

        return $query;
    }

    /** Filtro de preço. */
    /**
     * @param  Builder<Space>  $query
     * @return Builder<Space>
     */
    public function scopePriceFilter(Builder $query, ?string $type, ?float $min, ?float $max): Builder
    {
        if ($type === self::PRICE_FREE) {
            return $query->where('is_free', true);
        }

        $column = $this->getPriceColumn($type);

        if ($column) {
            $query->whereNotNull($column);
        }

        if ($min === null && $max === null) {
            return $query;
        }

        $columns = $column ? [$column] : ['hourly_price', 'daily_price', 'monthly_price'];

        return $query->where(function (Builder $where) use ($columns, $column, $min, $max) {
            foreach ($columns as $col) {
                $where->orWhere(function (Builder $range) use ($col, $min, $max) {
                    $range->when($min !== null, fn ($q) => $q->where($col, '>=', $min))
                        ->when($max !== null, fn ($q) => $q->where($col, '<=', $max));
                });
            }

            if (! $column && ($min === null || $min <= 0)) {
                $where->orWhere('is_free', true);
            }
        });
    }

    /** Ordena pelo menor preço (gratuitos primeiro) ou pelo preço da modalidade escolhida. */
    /**
     * @param  Builder<Space>  $query
     * @return Builder<Space>
     */
    public function scopeOrderByPrice(Builder $query, string $direction, ?string $type = null): Builder
    {
        $direction = strtolower($direction) === 'desc' ? 'desc' : 'asc';
        $column = $this->getPriceColumn($type);

        if ($column) {
            return $query->orderBy($column, $direction);
        }

        // Resolve o conflito de sintaxe entre bancos (SQLite vs MySQL/Postgres)
        $least = $query->getConnection() instanceof SQLiteConnection ? 'min' : 'least';
        $big = '999999999.99'; // Melhor precisão para campos decimais

        return $query->orderByRaw(
            "CASE WHEN is_free THEN 0 ELSE $least(COALESCE(hourly_price, $big), COALESCE(daily_price, $big), COALESCE(monthly_price, $big)) END $direction"
        );
    }

    /** Admin gerencia todos os locais; os demais usuários, só os próprios. */
    public function manageableBy(User $user): bool
    {
        return $user->isAdmin() || $this->user_id === $user->id;
    }

    // --- Relações ---

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return HasMany<SpaceReview, $this> */
    public function reviews(): HasMany
    {
        return $this->hasMany(SpaceReview::class);
    }

    /** @return HasMany<Reservation, $this> */
    public function reservations(): HasMany
    {
        return $this->hasMany(Reservation::class);
    }

    /** @return HasMany<Booking, $this> */
    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    /** @return BelongsToMany<User, $this, Pivot> */
    public function favoritedBy(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'favorites')->withTimestamps();
    }

    /** @return HasMany<SpacePhoto, $this> */
    public function photos(): HasMany
    {
        return $this->hasMany(SpacePhoto::class)->orderBy('position')->orderBy('id');
    }

    // --- Métodos Auxiliares ---

    /** Retorna a coluna do banco baseada no tipo de preço */
    private function getPriceColumn(?string $type): ?string
    {
        return match ($type) {
            self::PRICE_HOURLY => 'hourly_price',
            self::PRICE_DAILY => 'daily_price',
            self::PRICE_MONTHLY => 'monthly_price',
            default => null,
        };
    }
}
