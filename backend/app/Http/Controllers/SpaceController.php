<?php

namespace App\Http\Controllers;

use App\Http\Requests\SpaceRequest;
use App\Http\Resources\SpaceResource;
use App\Models\Booking;
use App\Models\Space;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class SpaceController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $validated = $request->validate([
            'page' => ['sometimes', 'integer', 'between:1,100000'],
            'q' => ['nullable', 'string', 'max:150'],
            'status' => ['nullable', 'string', Rule::in(['active', 'inactive'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $user = $this->authenticatedUser($request);
        $query = Space::query()->with(['photos', 'user'])->withStats($user)->latest('id');

        if (! $user->isAdmin()) {
            $query->where('user_id', $user->id);
        }

        $query->search($validated['q'] ?? null);

        match ($validated['status'] ?? null) {
            'active' => $query->where('is_active', true),
            'inactive' => $query->where('is_active', false),
            default => null,
        };

        $perPage = (int) ($validated['per_page'] ?? 10);

        return SpaceResource::collection($query->paginate($perPage)->withQueryString());
    }

    public function store(SpaceRequest $request): JsonResponse
    {
        if (! $this->authenticatedUser($request)->isAdmin()) {
            abort(403, 'Acesso restrito a administradores.');
        }

        $space = Space::create([
            ...$request->validated(),
            'user_id' => $this->authenticatedUser($request)->id,
        ]);

        return (new SpaceResource($space->load('photos')))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Request $request, Space $space): SpaceResource
    {
        $this->authorizeSpace($request, $space);

        return new SpaceResource($space->load('photos'));
    }

    public function update(SpaceRequest $request, Space $space): SpaceResource
    {
        $this->authorizeSpace($request, $space);
        $space->update($request->validated());

        return new SpaceResource($space->load('photos'));
    }

    public function destroy(Request $request, Space $space): JsonResponse
    {
        $photoPaths = DB::transaction(function () use ($request, $space) {
            $space = Space::query()->lockForUpdate()->findOrFail($space->id);
            $this->authorizeSpace($request, $space);
            $now = now()->utc();

            $hasActiveFutureBookings = $space->bookings()
                ->whereIn('status', [Booking::STATUS_PENDING, Booking::STATUS_CONFIRMED])
                ->where('end_time', '>', $now)
                ->exists();

            $hasActiveReservations = $space->reservations()
                ->confirmed()
                ->where('ends_at', '>', $now)
                ->exists();

            if ($hasActiveFutureBookings || $hasActiveReservations) {
                throw ValidationException::withMessages([
                    'space' => ['Não é possível excluir um local com reservas ativas futuras. Desative o local ou cancele as reservas primeiro.'],
                ]);
            }

            // Guarda os caminhos e apaga do disco somente após confirmar a exclusão no banco.
            $photoPaths = $space->photos()->pluck('path')->all();
            $space->delete();

            return $photoPaths;
        }, 3);

        foreach ($photoPaths as $path) {
            Storage::disk('public')->delete($path);
        }

        return response()->json(['message' => 'Local excluído.']);
    }

    private function authorizeSpace(Request $request, Space $space): void
    {
        // 404 (e não 403) para não revelar que o local existe
        abort_unless($space->manageableBy($this->authenticatedUser($request)), 404);
    }
}
