<?php

namespace App\Http\Resources;

use App\Models\Space;
use App\Models\SpacePhoto;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Space */
class SpaceResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $photos = $this->relationLoaded('photos') ? $this->photos : collect();

        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'capacity' => $this->capacity,

            'zip_code' => $this->zip_code,
            'street' => $this->street,
            'number' => $this->number,
            'complement' => $this->complement,
            'neighborhood' => $this->neighborhood,
            'city' => $this->city,
            'state' => $this->state,

            'hourly_price' => $this->hourly_price !== null ? (float) $this->hourly_price : null,
            'daily_price' => $this->daily_price !== null ? (float) $this->daily_price : null,
            'monthly_price' => $this->monthly_price !== null ? (float) $this->monthly_price : null,
            'is_free' => (bool) $this->is_free,
            'booking_enabled' => $this->booking_enabled,
            'source_url' => $this->source_url,
            'osm_ref' => $this->osm_ref,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'catalog_details' => $this->catalog_details,

            // Preenchidos por Space::withStats(); sem isso, ficam nulos/zerados.
            'rating_avg' => ($avg = ($this->resource->getAttributes()['reviews_avg_rating'] ?? null)) !== null ? round((float) $avg, 1) : null,
            'reviews_count' => (int) ($this->resource->getAttributes()['reviews_count'] ?? 0),
            'is_favorite' => (bool) ($this->resource->getAttributes()['is_favorite'] ?? false),

            'opening_hours' => $this->opening_hours ?? [],
            'availability' => $this->availability ?? [],
            'timezone' => config('coworking.timezone'),
            'amenities' => $this->amenities ?? [],
            'is_active' => $this->is_active,
            'owner_id' => $this->user_id,
            'owner' => $this->whenLoaded('user', fn (User $user) => ['id' => $user->id, 'name' => $user->name]),

            'photos' => $photos
                ->map(fn (SpacePhoto $photo) => [
                    'id' => $photo->id,
                    'url' => route('photos.show', $photo),
                ])
                ->values(),
            'cover_url' => $photos->isNotEmpty() ? route('photos.show', $photos->first()) : null,

            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
