<?php

namespace App\Http\Controllers;

use App\Http\Resources\SpaceResource;
use App\Models\Space;
use App\Models\SpacePhoto;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class SpacePhotoController extends Controller
{
    private const MAX_PHOTO_SIDE = 4096;

    /** Rota pública: o <img> do navegador não consegue mandar o Bearer token. */
    public function show(SpacePhoto $photo): Response
    {
        $disk = Storage::disk('public');

        abort_unless($disk->exists($photo->path), 404);

        return $disk->response($photo->path, null, [
            'Cache-Control' => 'public, max-age=86400',
        ]);
    }

    public function store(Request $request, Space $space): JsonResponse
    {
        abort_unless($space->manageableBy($this->authenticatedUser($request)), 404);

        $request->validate([
            'photos' => ['required', 'array', 'min:1', 'max:'.Space::MAX_PHOTOS],
            'photos.*' => [
                'bail', 'file', 'max:5120', 'image', 'mimes:jpg,jpeg,png,webp',
                'dimensions:max_width='.self::MAX_PHOTO_SIDE.',max_height='.self::MAX_PHOTO_SIDE,
            ],
        ], [
            'photos.required' => 'Selecione ao menos uma foto.',
            'photos.max' => 'Envie no máximo '.Space::MAX_PHOTOS.' fotos por vez.',
            'photos.*.image' => 'Envie apenas imagens (JPG, PNG ou WebP).',
            'photos.*.mimes' => 'Envie apenas imagens JPG, PNG ou WebP.',
            'photos.*.max' => 'Cada foto deve ter no máximo 5 MB.',
            'photos.*.dimensions' => 'Cada foto deve ter largura e altura de até '.self::MAX_PHOTO_SIDE.' pixels.',
            'photos.*.uploaded' => 'Não foi possível enviar uma das fotos (arquivo grande demais para o servidor).',
        ]);

        $files = $request->file('photos');
        $storedPaths = [];

        try {
            DB::transaction(function () use ($space, $files, &$storedPaths) {
                $lockedSpace = Space::query()->whereKey($space->id)->lockForUpdate()->firstOrFail();

                if ($lockedSpace->photos()->count() + count($files) > Space::MAX_PHOTOS) {
                    throw ValidationException::withMessages([
                        'photos' => ['Cada local aceita no máximo '.Space::MAX_PHOTOS.' fotos.'],
                    ]);
                }

                $position = $lockedSpace->photos()->max('position');
                $position = $position === null ? 0 : $position + 1;

                foreach ($files as $file) {
                    $path = $file->store("spaces/{$lockedSpace->id}", 'public');
                    if ($path === false) {
                        throw new RuntimeException('Não foi possível armazenar a foto.');
                    }

                    $storedPaths[] = $path;

                    $lockedSpace->photos()->create([
                        'path' => $path,
                        'original_name' => mb_substr($file->getClientOriginalName(), 0, 255),
                        'position' => $position++,
                    ]);
                }
            });
        } catch (Throwable $e) {
            foreach ($storedPaths as $path) {
                Storage::disk('public')->delete($path);
            }

            throw $e;
        }

        return (new SpaceResource($space->load('photos')))
            ->response()
            ->setStatusCode(201);
    }

    /** Recebe os ids das fotos na ordem desejada; a primeira vira a capa. */
    public function reorder(Request $request, Space $space): SpaceResource
    {
        abort_unless($space->manageableBy($this->authenticatedUser($request)), 404);

        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:'.Space::MAX_PHOTOS],
            'ids.*' => ['integer', 'distinct'],
        ], [
            'ids.required' => 'Informe a ordem das fotos.',
            'ids.min' => 'Informe ao menos uma foto para reordenar.',
            'ids.*.distinct' => 'Há fotos repetidas na ordenação.',
        ]);

        $requestedIds = array_values(array_map('intval', $data['ids']));

        DB::transaction(function () use ($space, $requestedIds) {
            $existingIds = $space->photos()->lockForUpdate()->pluck('id')->map(fn ($id) => (int) $id)->all();
            $invalidIds = array_diff($requestedIds, $existingIds);

            if ($invalidIds !== []) {
                throw ValidationException::withMessages([
                    'ids' => ['Uma ou mais fotos informadas não pertencem a este local.'],
                ]);
            }

            // Mantém eventuais fotos omitidas ordenadas após as informadas para evitar colisão de posição.
            $remainingIds = array_values(array_diff($existingIds, $requestedIds));
            $orderedIds = [...$requestedIds, ...$remainingIds];

            foreach ($orderedIds as $position => $id) {
                SpacePhoto::where('space_id', $space->id)
                    ->where('id', $id)
                    ->update(['position' => $position]);
            }
        });

        return new SpaceResource($space->load('photos'));
    }

    public function destroy(Request $request, Space $space, SpacePhoto $photo): SpaceResource
    {
        abort_unless($space->manageableBy($this->authenticatedUser($request)), 404);
        abort_unless($photo->space_id === $space->id, 404);

        $path = $photo->path;

        DB::transaction(function () use ($space, $photo) {
            $photo->delete();

            $remaining = $space->photos()->lockForUpdate()->pluck('id');
            foreach ($remaining as $position => $id) {
                SpacePhoto::where('space_id', $space->id)
                    ->where('id', $id)
                    ->update(['position' => $position]);
            }
        });

        Storage::disk('public')->delete($path);

        return new SpaceResource($space->load('photos'));
    }
}
