<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('spaces', function (Blueprint $table) {
            $table->string('osm_ref', 40)->nullable()->unique();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->string('street')->nullable()->change();
        });
    }

    public function down(): void
    {
        DB::table('spaces')->whereNull('street')->update(['street' => '']);

        Schema::table('spaces', function (Blueprint $table) {
            $table->dropUnique(['osm_ref']);
            $table->dropColumn(['osm_ref', 'latitude', 'longitude']);
            $table->string('street')->nullable(false)->change();
        });
    }
};
