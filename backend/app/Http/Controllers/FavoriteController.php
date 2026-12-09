<?php

namespace App\Http\Controllers;

use App\Http\Resources\SpaceResource;
use App\Models\Space;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class FavoriteController extends Controller
{
    /** Locais favoritados pelo usuário logado (mais recentes primeiro). Só os ativos aparecem. */
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate(['page' => ['sometimes', 'integer', 'between:1,100000']]);
        $user = $this->authenticatedUser($request);

        $spaces = $user->favoriteSpaces()
            ->with('photos')
            ->withStats($user)
            ->where('spaces.is_active', true)
            ->orderByDesc('favorites.created_at')
            ->orderByDesc('favorites.id')
            ->paginate(15)
            ->withQueryString();

        return SpaceResource::collection($spaces);
    }

    public function store(Request $request, Space $space): JsonResponse
    {
        abort_unless($space->is_active, 404);

        $timestamp = now();
        DB::table('favorites')->upsert([
            'user_id' => $this->authenticatedUser($request)->id,
            'space_id' => $space->id,
            'created_at' => $timestamp,
            'updated_at' => $timestamp,
        ], ['user_id', 'space_id'], ['space_id']);

        return response()->json(['favorited' => true]);
    }

    public function destroy(Request $request, Space $space): JsonResponse
    {
        $this->authenticatedUser($request)->favoriteSpaces()->detach($space->id);

        return response()->json(['favorited' => false]);
    }
}
