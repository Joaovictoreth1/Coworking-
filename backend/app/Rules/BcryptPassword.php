<?php

declare(strict_types=1);

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Translation\PotentiallyTranslatedString;
use SensitiveParameter;

class BcryptPassword implements ValidationRule
{
    /**
     * @param  Closure(string, ?string=): PotentiallyTranslatedString  $fail
     */
    public function validate(string $attribute, #[SensitiveParameter] mixed $value, Closure $fail): void
    {
        if (! is_string($value) || config('hashing.driver') !== 'bcrypt') {
            return;
        }

        if (str_contains($value, "\0")) {
            $fail('A senha não pode conter um caractere nulo.');

            return;
        }

        $configuredLimit = (int) config('hashing.bcrypt.limit');
        $limit = $configuredLimit > 0 ? min($configuredLimit, 72) : 72;

        if (strlen($value) > $limit) {
            $fail("A senha deve ter no máximo {$limit} bytes.");
        }
    }
}
