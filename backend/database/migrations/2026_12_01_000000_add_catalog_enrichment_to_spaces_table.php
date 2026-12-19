<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('spaces', function (Blueprint $table) {
            $table->string('catalog_ref', 80)->nullable()->unique();
            $table->json('catalog_details')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('spaces', function (Blueprint $table) {
            $table->dropUnique(['catalog_ref']);
            $table->dropColumn(['catalog_ref', 'catalog_details']);
        });
    }
};
