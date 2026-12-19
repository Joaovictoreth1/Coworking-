<?php

namespace App\Http\Controllers;

use App\Http\Requests\Auth\ChangePasswordRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        // Apenas os campos do modelo de usuário são passados para o create
        $user = User::create($request->safe()->only(['name', 'email', 'password']));

        return response()->json([
            'user' => new UserResource($user),
            'token' => $user->createApiToken($request->device_name ?? 'app'),
        ], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        // A validação ocorre no LoginRequest
        $user = User::where('email', $request->email)->first();

        if (! $user || ! Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['E-mail ou senha incorretos.'],
            ]);
        }

        return response()->json([
            'user' => new UserResource($user),
            'token' => $user->createApiToken($request->device_name ?? 'app'),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => new UserResource($request->user()),
        ]);
    }

    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        $user = $request->user();

        if (! Hash::check($request->input('current_password'), $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['A senha atual está incorreta.'],
            ]);
        }

        // O cast "hashed" do modelo faz o hash da nova senha.
        $user->password = $request->input('password');
        $user->save();

        // Encerra as outras sessões (outros dispositivos); a atual continua ativa.
        $current = $request->attributes->get('api_token');
        $user->apiTokens()
            ->when($current, fn ($q) => $q->where('id', '!=', $current->id))
            ->delete();

        return response()->json(['message' => 'Senha alterada com sucesso.']);
    }

    public function logout(Request $request): JsonResponse
    {
        // Mantive sua lógica original, mas se estiver usando o Laravel Sanctum padrão,
        // o ideal seria: $request->user()->currentAccessToken()->delete();
        $request->attributes->get('api_token')?->delete();

        return response()->json(['message' => 'Sessão encerrada.']);
    }
}
